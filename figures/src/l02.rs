//! Lesson 2, events, light cones and simultaneity: the three kinds of separation from an event,
//! then two flashes that are simultaneous for the station and not for a ship passing at 0.6 c.

use srkit_core::{kinematics::Event, segment::Segment, worldline::WorldlineBuf, Vec3};
use srkit_edu::{
    Colour, Cone, Dash, Diagram, Error, Frame, Placement, Style, Theme, TickNumbers, View,
};

use crate::Figure;

/// The light cone of an event, then one event of each kind: inside (timelike), on (lightlike)
/// and outside (spacelike). `step` runs from 1 to 4.
pub fn cone(step: u32, theme: Theme) -> Result<String, Error> {
    let here = Event::new(0.0, Vec3::ZERO);
    let mut diagram = Diagram::new(View::equal_scales((-5.0, 5.0), (-3.0, 5.0), 40.0))?;
    diagram
        .theme(theme)
        .legend(false)
        .axis_titles("x (ly)", "t (yr)");
    diagram
        .light_cone(here, Cone::Both, "Light cone of Here", Style::light())?
        .event_placed(here, "Here", Placement::Left, Style::horizon())?;
    if step >= 2 {
        diagram.event_placed(
            Event::new(3.0, Vec3::new(1.0, 0.0, 0.0)),
            "A: timelike",
            Placement::Right,
            Style::series(0),
        )?;
    }
    if step >= 3 {
        diagram.event_placed(
            Event::new(2.0, Vec3::new(-2.0, 0.0, 0.0)),
            "B: lightlike",
            Placement::Left,
            Style::series(2),
        )?;
    }
    if step >= 4 {
        diagram.event_placed(
            Event::new(1.0, Vec3::new(4.0, 0.0, 0.0)),
            "C: spacelike",
            Placement::Above,
            Style::series(1),
        )?;
    }
    Ok(diagram.render())
}

/// Two flashes at x = ±3 ly, both at t = 2 yr for the station. Steps 1 to 3 draw them in the
/// station's frame, adding the ship and then the ship's line of simultaneity through the midpoint;
/// step 4 redraws everything in the ship's frame, where the right flash comes first.
pub fn simultaneity(step: u32, theme: Theme) -> Result<String, Error> {
    let origin = Event::new(0.0, Vec3::ZERO);
    let v = 0.6;
    let ship = WorldlineBuf::new(
        [Segment::inertial(
            -20.0,
            20.0,
            Vec3::new(-20.0 * v, 0.0, 0.0),
            Vec3::new(v, 0.0, 0.0),
        )],
        0.0,
        0.0,
    )
    .map_err(|_| Error::NonFinite)?;
    let station = WorldlineBuf::new([Segment::rest(-20.0, 20.0, Vec3::ZERO)], 0.0, 0.0)
        .map_err(|_| Error::NonFinite)?;
    let (ship, station) = (ship.view(), station.view());
    let station_frame = Frame::new(origin, 0.0);
    let ship_frame = Frame::from_velocity(origin, v)?;
    let left = Event::new(2.0, Vec3::new(-3.0, 0.0, 0.0));
    let right = Event::new(2.0, Vec3::new(3.0, 0.0, 0.0));
    let middle = Event::new(2.0, Vec3::ZERO);
    // The midpoint's time in the ship's frame: gamma t, with gamma = 1.25.
    let gamma = 1.0 / (1.0 - v * v).sqrt();
    let middle_ship_t = gamma * middle.t;

    let mut view = View::equal_scales((-6.0, 6.0), (-1.0, 6.0), 36.0);
    if step >= 4 {
        view = view.frame(ship_frame);
    }
    let mut diagram = Diagram::new(view)?;
    diagram.theme(theme).legend(false).axis_titles(
        if step >= 4 { "x′ (ly)" } else { "x (ly)" },
        if step >= 4 { "t′ (yr)" } else { "t (yr)" },
    );
    diagram
        .simultaneity(
            station_frame,
            middle.t,
            "Station's now at t = 2",
            Style::new(Colour::Series(2), 1.25, Dash::DashDot),
        )?
        .worldline(&station, "Station", Style::series(2))?;
    if step >= 2 {
        diagram
            .worldline(&ship, "Ship", Style::series(0))?
            .proper_time_ticks(
                &ship,
                1.0,
                TickNumbers::None,
                "Ship clock",
                Style::series(0),
            )?;
    }
    if step >= 3 {
        diagram.simultaneity(
            ship_frame,
            middle_ship_t,
            "Ship's now through the midpoint",
            Style::new(Colour::Series(1), 1.25, Dash::DashDot),
        )?;
    }
    diagram
        .event_placed(left, "Left flash", Placement::Above, Style::light())?
        .event_placed(right, "Right flash", Placement::Above, Style::light())?;
    Ok(diagram.render())
}

/// Every figure of lesson 2.
pub fn figures(theme: Theme) -> Vec<Figure> {
    let mut out = Vec::new();
    for step in 1..=4 {
        out.push((format!("l02-cone-step{step}"), cone(step, theme)));
    }
    for step in 1..=4 {
        out.push((format!("l02-sim-step{step}"), simultaneity(step, theme)));
    }
    out
}
