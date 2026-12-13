//! Renders the course's spacetime diagrams to SVG with srkit-edu.
//!
//! ```sh
//! cargo run --release --manifest-path figures/Cargo.toml -- OUT_DIR
//! ```
//!
//! Every figure is deterministic, byte for byte, so the SVGs can be checked in CI.
//! Lesson 1 ("Light and the postulates, c = 1") builds the "ship at 0.6 c" diagram in
//! four layers, one SVG per animation step, all with the same window so they line up.

use std::{fs, path::Path, process::ExitCode};

use srkit_core::{kinematics::Event, segment::Segment, worldline::WorldlineBuf, Vec3};
use srkit_edu::{Colour, Cone, Dash, Diagram, Error, Frame, Style, Theme, TickNumbers, View};

/// One layer of the lesson 1 build-up.
#[derive(Clone, Copy, PartialEq, PartialOrd)]
enum Layer {
    /// Axes and the light cone of the launch: light runs at 45 degrees when c = 1.
    Light = 1,
    /// The ship's worldline at 0.6 c.
    Ship = 2,
    /// The ship's clock, ticking every year of proper time.
    Clock = 3,
    /// The ship's own axes, tilted towards the light cone.
    Axes = 4,
}

/// Lesson 1: a ship leaving the origin at 0.6 c, in years and light-years.
fn ship_at_0_6(layer: Layer, theme: Theme) -> Result<String, Error> {
    let origin = Event::new(0.0, Vec3::ZERO);
    let velocity = Vec3::new(0.6, 0.0, 0.0);
    let ship = WorldlineBuf::new(
        [Segment::inertial(0.0, 10.0, Vec3::ZERO, velocity)],
        0.0,
        0.0,
    )
    .map_err(|_| Error::NonFinite)?;
    let ship = ship.view();

    // 40 pixels to the year and to the light-year, so light runs at 45 degrees.
    let mut diagram = Diagram::new(View::equal_scales((-4.0, 8.0), (0.0, 10.0), 40.0))?;
    // No legend (the slide text names each line) and no title (the slide has one) on any layer, so all four SVGs share one layout
    // and line up exactly when the slide steps through them.
    diagram
        .theme(theme)
        .legend(false)
        .axis_titles("x (ly)", "t (yr)");

    diagram.light_cone(
        origin,
        Cone::Future,
        "Light from the launch",
        Style::light(),
    )?;
    if layer >= Layer::Ship {
        diagram.worldline(&ship, "Ship", Style::series(0))?;
    }
    if layer >= Layer::Clock {
        diagram.proper_time_ticks(
            &ship,
            1.0,
            TickNumbers::Right,
            "Ship clock, every year",
            Style::series(0),
        )?;
    }
    if layer >= Layer::Axes {
        let ship_frame = Frame::moving_with(&ship, 0.0, Vec3::X)?;
        diagram.frame_axes(
            ship_frame,
            "Ship's axes",
            Style::new(Colour::Series(1), 1.25, Dash::DashDot),
        )?;
    }
    Ok(diagram.render())
}

fn write(dir: &Path, name: &str, svg: Result<String, Error>) -> Result<(), String> {
    let svg = svg.map_err(|e| format!("{name}: {e}"))?;
    fs::write(dir.join(name), svg).map_err(|e| format!("{name}: {e}"))
}

fn main() -> ExitCode {
    let out = std::env::args()
        .nth(1)
        .unwrap_or_else(|| "build/figures".into());
    let dir = Path::new(&out);
    let run = || -> Result<(), String> {
        fs::create_dir_all(dir).map_err(|e| e.to_string())?;
        for layer in [Layer::Light, Layer::Ship, Layer::Clock, Layer::Axes] {
            let n = layer as u8;
            write(
                dir,
                &format!("l01-ship-step{n}.svg"),
                ship_at_0_6(layer, Theme::Light),
            )?;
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
