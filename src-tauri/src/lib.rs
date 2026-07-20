use std::{
    fs,
    path::{Path, PathBuf},
};

use serde::{Deserialize, Serialize};
use tauri::Manager;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct PdfFilePayload {
    file_name: String,
    bytes: Vec<u8>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SavedPdfBatch {
    directory: String,
    file_names: Vec<String>,
}

fn safe_name(value: &str, fallback: &str) -> String {
    let cleaned: String = value
        .chars()
        .map(|character| match character {
            '\\' | '/' | ':' | '*' | '?' | '"' | '<' | '>' | '|' => '-',
            _ => character,
        })
        .collect();
    let trimmed = cleaned.trim().trim_matches('.');

    if trimmed.is_empty() {
        fallback.to_string()
    } else {
        trimmed.to_string()
    }
}

fn unique_directory(parent: &Path, requested_name: &str) -> PathBuf {
    let candidate = parent.join(requested_name);
    if !candidate.exists() {
        return candidate;
    }

    for index in 2..=999 {
        let candidate = parent.join(format!("{requested_name}-{index}"));
        if !candidate.exists() {
            return candidate;
        }
    }

    parent.join(format!("{requested_name}-new"))
}

#[tauri::command]
fn save_pdf_batch(
    app: tauri::AppHandle,
    folder_name: String,
    files: Vec<PdfFilePayload>,
) -> Result<SavedPdfBatch, String> {
    if files.is_empty() || files.len() > 20 {
        return Err("PDF 文件数量必须在 1 到 20 之间。".to_string());
    }

    let download_directory = app
        .path()
        .download_dir()
        .map_err(|error| format!("无法获取下载目录：{error}"))?;
    let safe_folder_name = safe_name(&folder_name, "oralcalc");
    let output_directory = unique_directory(&download_directory, &safe_folder_name);

    fs::create_dir_all(&output_directory).map_err(|error| format!("无法创建保存目录：{error}"))?;

    let mut file_names = Vec::with_capacity(files.len());
    for (index, file) in files.into_iter().enumerate() {
        let fallback_name = format!("worksheet-{:02}.pdf", index + 1);
        let mut file_name = safe_name(&file.file_name, &fallback_name);
        if !file_name.to_ascii_lowercase().ends_with(".pdf") {
            file_name.push_str(".pdf");
        }

        fs::write(output_directory.join(&file_name), file.bytes)
            .map_err(|error| format!("无法保存 {file_name}：{error}"))?;
        file_names.push(file_name);
    }

    Ok(SavedPdfBatch {
        directory: output_directory.to_string_lossy().into_owned(),
        file_names,
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![save_pdf_batch])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
