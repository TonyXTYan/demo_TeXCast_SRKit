//! Renders the course's spacetime diagrams to SVG with srkit-edu.
//!
//! ```sh
//! cargo run --release --manifest-path figures/Cargo.toml -- OUT_DIR
//! ```
//!
//! Every figure is deterministic, byte for byte, so the SVGs can be checked in CI.
//! Lesson 1 ("Light and the postulates, c = 1") builds the "ship at 0.6 c" diagram in
//! four layers, one SVG per animation step, all with the same window so they line up, then
//! boosts the same scene from the station's frame into the ship's frame in equal steps of
//! rapidity, the way SR Kit's Navigator turns its spacetime chart from one frame to another.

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

/// Steps of the boost from the station's frame (step 0) to the ship's (step `BOOST_STEPS`).
const BOOST_STEPS: u32 = 6;

/// Lesson 1: the station and the ship at 0.6 c, drawn by an observer whose rapidity is
/// `step / BOOST_STEPS` of the ship's. Equal steps in rapidity look like a steady turn,
/// because rapidities add along one axis where velocities do not.
fn boost(step: u32, theme: Theme) -> Result<String, Error> {
    let origin = Event::new(0.0, Vec3::ZERO);
    let v = 0.6;
    let velocity = Vec3::new(v, 0.0, 0.0);
    let station = WorldlineBuf::new([Segment::rest(-20.0, 20.0, Vec3::ZERO)], 0.0, 0.0)
        .map_err(|_| Error::NonFinite)?;
    let ship = WorldlineBuf::new(
        [Segment::inertial(-20.0, 20.0, velocity * -20.0, velocity)],
        0.0,
        0.0,
    )
    .map_err(|_| Error::NonFinite)?;
    let (station, ship) = (station.view(), ship.view());
    let ship_frame = Frame::moving_with(&ship, 0.0, Vec3::X)?;
    let station_frame = Frame::new(origin, 0.0);
    let observer = Frame::new(
        origin,
        ship_frame.rapidity * f64::from(step) / f64::from(BOOST_STEPS),
    );

    let view = View::equal_scales((-5.0, 5.0), (-1.0, 8.0), 40.0).frame(observer);
    let mut diagram = Diagram::new(view)?;
    // As for the ship diagram: no legend and no title, so every step shares one layout.
    diagram
        .theme(theme)
        .legend(false)
        .axis_titles("x (ly)", "t (yr)");
    diagram
        .light_cone(
            origin,
            Cone::Both,
            "Light cone of the meeting",
            Style::light(),
        )?
        .frame_axes(
            station_frame,
            "Station's axes",
            Style::new(Colour::Series(2), 1.25, Dash::DashDot),
        )?
        .frame_axes(
            ship_frame,
            "Ship's axes",
            Style::new(Colour::Series(1), 1.25, Dash::DashDot),
        )?
        .worldline(&station, "Station", Style::series(2))?
        .worldline(&ship, "Ship", Style::series(0))?
        .proper_time_ticks(
            &station,
            1.0,
            TickNumbers::None,
            "Station clock, every year",
            Style::series(2),
        )?
        .proper_time_ticks(
            &ship,
            1.0,
            TickNumbers::None,
            "Ship clock, every year",
            Style::series(0),
        )?;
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
        for step in 0..=BOOST_STEPS {
            write(
                dir,
                &format!("l01-boost-step{step}.svg"),
                boost(step, Theme::Light),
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
