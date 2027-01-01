// Noyau de l'application : télécharger, enregistrer un rapport, ouvrir un lien. L'analyse se fait dans l'interface.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{io::Read, path::PathBuf, time::Duration};
use tauri::{ipc::Response, AppHandle, Manager};
use ureq::http::Uri;

const MAX_BYTES: u64 = 400_000_000;

/// Sites d'où Vigile a le droit de lire un projet.
const SOURCES: &[&str] = &[
    "api.github.com",
    "codeload.github.com",
    "huggingface.co",
    "registry.npmjs.org",
    "pypi.org",
    "files.pythonhosted.org",
];
/// Pages que l'utilisateur peut ouvrir dans son navigateur.
const PAGES: &[&str] = &[
    "github.com",
    "huggingface.co",
    "www.npmjs.com",
    "pypi.org",
    "www.virustotal.com",
];

fn host(url: &str) -> Option<String> {
    let uri: Uri = url.parse().ok()?;
    let authority = uri.authority()?;
    if uri.scheme_str() != Some("https")
        || authority.as_str().contains('@')
        || authority.port().is_some()
    {
        return None;
    }
    Some(authority.host().to_ascii_lowercase())
}

fn source_allowed(url: &str) -> bool {
    // Hugging Face sert ses gros fichiers depuis des sous-domaines de hf.co et huggingface.co.
    host(url).is_some_and(|h| {
        SOURCES.contains(&h.as_str()) || h.ends_with(".hf.co") || h.ends_with(".huggingface.co")
    })
}

fn page_allowed(url: &str) -> bool {
    host(url).is_some_and(|h| PAGES.contains(&h.as_str()))
}

fn download(mut url: String, range: Option<String>) -> Result<Vec<u8>, String> {
    let agent: ureq::Agent = ureq::Agent::config_builder()
        .https_only(true)
        .max_redirects(0)
        .max_redirects_will_error(false)
        .http_status_as_error(false)
        .timeout_connect(Some(Duration::from_secs(20)))
        .timeout_global(Some(Duration::from_secs(300)))
        .tls_config(
            ureq::tls::TlsConfig::builder()
                .root_certs(ureq::tls::RootCerts::PlatformVerifier)
                .build(),
        )
        .build()
        .into();
    // Les redirections sont suivies à la main pour vérifier chaque adresse.
    for _ in 0..6 {
        if !source_allowed(&url) {
            return Err("adresse non autorisée".into());
        }
        let mut request = agent.get(&url).header("User-Agent", "vigile-desktop");
        if let Some(r) = &range {
            request = request.header("Range", r);
        }
        let mut response = request.call().map_err(|e| e.to_string())?;
        let status = response.status().as_u16();
        let header = |name: &str| {
            response
                .headers()
                .get(name)
                .and_then(|v| v.to_str().ok())
                .map(str::to_owned)
        };
        if (300..400).contains(&status) {
            let next = header("location").ok_or("redirection vide")?;
            url = if next.starts_with('/') {
                format!("https://{}{next}", host(&url).ok_or("adresse invalide")?)
            } else {
                next
            };
            continue;
        }
        let meta = serde_json::json!({
            "status": status,
            "url": url,
            "headers": { "link": header("link"), "retry-after": header("retry-after") }
        })
        .to_string();
        let mut out = (meta.len() as u32).to_le_bytes().to_vec();
        out.extend_from_slice(meta.as_bytes());
        let start = out.len() as u64;
        let read = response
            .body_mut()
            .with_config()
            .limit(MAX_BYTES + 1)
            .reader()
            .read_to_end(&mut out)
            .map_err(|e| e.to_string())?;
        if start + read as u64 > MAX_BYTES {
            return Err("fichier trop lourd".into());
        }
        return Ok(out);
    }
    Err("trop de redirections".into())
}

/// Réponse : longueur des métadonnées (4 octets), métadonnées JSON, puis contenu brut.
#[tauri::command]
async fn net_get(url: String, range: Option<String>) -> Result<Response, String> {
    tauri::async_runtime::spawn_blocking(move || download(url, range))
        .await
        .map_err(|e| e.to_string())?
        .map(Response::new)
}

/// Enregistre un rapport dans Téléchargements (ou le dossier personnel), sans jamais écraser un fichier existant.
#[tauri::command]
fn save_report(app: AppHandle, name: String, text: String) -> Result<String, String> {
    let dir: PathBuf = app
        .path()
        .download_dir()
        .or_else(|_| app.path().home_dir())
        .map_err(|e| e.to_string())?;
    let stem: String = name
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' || c == '_' {
                c
            } else {
                '_'
            }
        })
        .take(80)
        .collect();
    for n in 0..1000 {
        let suffix = if n == 0 {
            String::new()
        } else {
            format!("-{n}")
        };
        let path = dir.join(format!("{stem}{suffix}.json"));
        match std::fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&path)
        {
            Ok(mut file) => {
                std::io::Write::write_all(&mut file, text.as_bytes()).map_err(|e| e.to_string())?;
                return Ok(path.display().to_string());
            }
            Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => continue,
            Err(e) => return Err(e.to_string()),
        }
    }
    Err("trop de rapports du même nom".into())
}

#[tauri::command]
fn open_page(url: String) -> Result<(), String> {
    if !page_allowed(&url) {
        return Err("adresse non autorisée".into());
    }
    tauri_plugin_opener::open_url(url, None::<&str>).map_err(|e| e.to_string())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![net_get, save_report, open_page])
        .run(tauri::generate_context!())
        .expect("Vigile n’a pas pu démarrer");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn seules_les_sources_prevues_sont_lues() {
        assert!(source_allowed("https://codeload.github.com/a/b/zip/HEAD"));
        assert!(source_allowed("https://us.aws.cdn.hf.co/x"));
        for bad in [
            "http://codeload.github.com/a",
            "https://evil.example/",
            "https://pypi.org.evil.example/",
            "https://pypi.org@evil.example/",
            "https://pypi.org:8443/",
            "https://evilhf.co/",
            "file:///etc/passwd",
            "https://127.0.0.1/",
        ] {
            assert!(!source_allowed(bad), "{bad}");
        }
    }

    #[test]
    fn seules_les_pages_prevues_s_ouvrent() {
        assert!(page_allowed("https://www.virustotal.com/gui/file/abc"));
        assert!(!page_allowed("https://evil.example/"));
        assert!(!page_allowed("javascript:alert(1)"));
    }
}
