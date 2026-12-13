//! Renders the course's spacetime diagrams to SVG with srkit-edu.
//!
//! ```sh
//! cargo run --release --manifest-path figures/Cargo.toml -- OUT_DIR
//! ```
//!
//! Every figure is deterministic, byte for byte, so CI can check it. A stepped figure is one SVG
//! per animation step, all drawn with the same window and no legend or title, so the steps line
//! up exactly when a slide shows them one after another.

use std::{fs, path::Path, process::ExitCode};

use srkit_edu::{Error, Theme};

mod l01;
mod l02;
mod l03;
mod l04;

/// A figure's file name (without `.svg`) and its SVG.
pub type Figure = (String, Result<String, Error>);

fn main() -> ExitCode {
    let out = std::env::args()
        .nth(1)
        .unwrap_or_else(|| "build/figures".into());
    let dir = Path::new(&out);
    let theme = Theme::Light;
    let figures = [
        l01::figures(theme),
        l02::figures(theme),
        l03::figures(theme),
        l04::figures(theme),
    ];
    let run = || -> Result<(), String> {
        fs::create_dir_all(dir).map_err(|e| e.to_string())?;
        for (name, svg) in figures.into_iter().flatten() {
            let svg = svg.map_err(|e| format!("{name}: {e}"))?;
            fs::write(dir.join(format!("{name}.svg")), svg).map_err(|e| format!("{name}: {e}"))?;
        }
        Ok(())
    };
    match run() {
        Ok(()) => ExitCode::SUCCESS,
        Err(e) => {
            eprintln!("course-figures: {e}");
            ExitCode::FAILURE
        }
    }
}
