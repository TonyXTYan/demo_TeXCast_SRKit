//! Lesson 3, the twins: a ship bounces from home to a star 3 ly away and back at 0.6 c, and
//! comes home 2 years younger; then the same kind of trip to Proxima Centauri at one gravity,
//! from srkit-edu's own twin-paradox scene.

use srkit_core::{kinematics::Event, segment::Segment, worldline::WorldlineBuf, Vec3};
use srkit_edu::{
    twin_paradox_diagram, Colour, Dash, Diagram, Error, Frame, Placement, Style, Theme,
    TickNumbers, View,
};

use crate::Figure;

/// The bounce, built up in five steps: home and the star; the way out; the way back; the ship's
/// lines of simultaneity just before and just after the turn; the jump they leave on home's clock.
pub fn bounce(step: u32, theme: Theme) -> Result<String, Error> {
    let (v, d) = (0.6, 3.0);
    let turn_t = d / v;
    let home = WorldlineBuf::new([Segment::rest(0.0, 2.0 * turn_t, Vec3::ZERO)], 0.0, 0.0)
        .map_err(|_| Error::NonFinite)?;
    let star = WorldlineBuf::new(
        [Segment::rest(0.0, 2.0 * turn_t, Vec3::new(d, 0.0, 0.0))],
        0.0,
        0.0,
    )
    .map_err(|_| Error::NonFinite)?;
    let out = Segment::inertial(0.0, turn_t, Vec3::ZERO, Vec3::new(v, 0.0, 0.0));
    let back = Segment::inertial(
        turn_t,
        2.0 * turn_t,
        Vec3::new(d, 0.0, 0.0),
        Vec3::new(-v, 0.0, 0.0),
    );
    let way_out = WorldlineBuf::new([out], 0.0, 0.0).map_err(|_| Error::NonFinite)?;
    let trip = WorldlineBuf::new([out, back], 0.0, 0.0).map_err(|_| Error::NonFinite)?;
    let (home, star, way_out, trip) = (home.view(), star.view(), way_out.view(), trip.view());
    let turn = Event::new(turn_t, Vec3::new(d, 0.0, 0.0));

    let mut diagram = Diagram::new(View::equal_scales((-1.5, 4.5), (0.0, 10.0), 36.0))?;
    diagram
        .theme(theme)
        .legend(false)
        .axis_titles("x (ly)", "t (yr)");
    diagram
        .worldline(&home, "Home", Style::series(2))?
        .proper_time_ticks(
            &home,
            1.0,
            TickNumbers::Left,
            "Home clock",
            Style::series(2),
        )?
        .worldline(&star, "Star", Style::series(3))?;
    match step {
        1 => {}
        2 => {
            diagram
                .worldline(&way_out, "Ship, out", Style::series(0))?
                .proper_time_ticks(
                    &way_out,
                    1.0,
                    TickNumbers::Right,
                    "Ship clock",
                    Style::series(0),
                )?;
        }
        _ => {
            diagram
                .worldline(&trip, "Ship", Style::series(0))?
                .proper_time_ticks(
                    &trip,
                    1.0,
                    TickNumbers::Right,
                    "Ship clock",
                    Style::series(0),
                )?;
        }
    }
    if step >= 4 {
        let before = Frame::from_velocity(turn, v)?;
        let after = Frame::from_velocity(turn, -v)?;
        diagram
            .simultaneity(
                before,
                turn.t,
                "Ship's now just before the turn",
                Style::new(Colour::Series(1), 1.25, Dash::DashDot),
            )?
            .simultaneity(
                after,
                turn.t,
                "Ship's now just after the turn",
                Style::new(Colour::Series(1), 1.25, Dash::Dashed),
            )?;
    }
    if step >= 5 {
        // Where those two lines cross home's worldline: t = turn_t -/+ v d.
        diagram
            .event_placed(
                Event::new(turn_t - v * d, Vec3::ZERO),
                "3.2",
                Placement::Right,
                Style::series(1),
            )?
            .event_placed(
                Event::new(turn_t + v * d, Vec3::ZERO),
                "6.8",
                Placement::Right,
                Style::series(1),
            )?;
    }
    diagram.event_placed(turn, "Turn", Placement::Right, Style::horizon())?;
    Ok(diagram.render())
}

/// Every figure of lesson 3.
pub fn figures(theme: Theme) -> Vec<Figure> {
    let mut out = Vec::new();
    for step in 1..=5 {
        out.push((format!("l03-bounce-step{step}"), bounce(step, theme)));
    }
    // Proxima Centauri (4.2465 ly) and back at one gravity (1.0323 ly/yr^2).
    out.push((
        "l03-proxima".into(),
        twin_paradox_diagram(4.2465, 1.0323).map(|mut d| d.theme(theme).render()),
    ));
    out
}
