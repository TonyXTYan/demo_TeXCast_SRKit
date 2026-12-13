//! Lesson 6, the sky ahead: 400 evenly spread test stars, seen by a traveller at 0, 0.5, 0.9 and
//! 0.99 c, from srkit-core's aberration and Doppler formulas. The whole sky is drawn as one disc
//! centred on the direction of travel: dead ahead in the middle, sideways on the inner ring, dead
//! behind at the rim (an azimuthal equidistant projection). Made-up stars, so no catalogue is
//! needed; the live Navigator on the next slide uses real ones.

use core::f64::consts::PI;
use std::fmt::Write;

use srkit_core::kinematics::{aberrate_angle, rapidity_of_speed};
use srkit_edu::Error;

use crate::Figure;

const SPEEDS: [f64; 4] = [0.0, 0.5, 0.9, 0.99];
const STARS: usize = 400;
const SIZE: f64 = 360.0;
const RIM: f64 = 160.0;

/// Directions spread evenly over the sky (a Fibonacci sphere): angle from ahead and azimuth.
fn stars() -> Vec<(f64, f64)> {
    let golden = PI * (3.0 - 5f64.sqrt());
    (0..STARS)
        .map(|i| {
            let z = 1.0 - (2.0 * i as f64 + 1.0) / STARS as f64;
            (z.acos(), (golden * i as f64).rem_euclid(2.0 * PI))
        })
        .collect()
}

fn sky(beta: f64) -> Result<String, Error> {
    let phi = rapidity_of_speed(beta);
    let gamma = phi.cosh();
    let c = SIZE / 2.0;
    let mut s = String::new();
    let w = |s: &mut String, t: String| s.push_str(&t);
    w(
        &mut s,
        format!(
            "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"{SIZE}\" height=\"{SIZE}\" viewBox=\"0 0 {SIZE} {SIZE}\" \
             font-family=\"sans-serif\" font-size=\"11\">\n<rect width=\"{SIZE}\" height=\"{SIZE}\" fill=\"#ffffff\"/>\n\
             <circle cx=\"{c}\" cy=\"{c}\" r=\"{RIM}\" fill=\"#10131a\"/>\n"
        ),
    );
    for (deg, label) in [(45.0, ""), (90.0, "sideways"), (135.0, "")] {
        let r = RIM * deg / 180.0;
        w(&mut s, format!("<circle cx=\"{c}\" cy=\"{c}\" r=\"{r:.2}\" fill=\"none\" stroke=\"#4a5060\" stroke-width=\"0.8\"/>\n"));
        if !label.is_empty() {
            w(&mut s, format!("<text x=\"{c}\" y=\"{:.2}\" fill=\"#9aa3b5\" text-anchor=\"middle\">{label}</text>\n", c - r - 4.0));
        }
    }
    for (theta, az) in stars() {
        // the star's direction seen aboard, measured from dead ahead
        let seen = aberrate_angle(theta, phi);
        // how much bluer and brighter it looks: received over emitted frequency
        let doppler = 1.0 / (gamma * (1.0 - beta * seen.cos()));
        if !(seen.is_finite() && doppler.is_finite()) {
            return Err(Error::NonFinite);
        }
        let r = RIM * seen / PI;
        let (x, y) = (c + r * az.cos(), c - r * az.sin());
        let size = (1.6 + 0.9 * doppler.ln()).clamp(0.6, 4.0);
        let colour = if doppler > 1.1 {
            "#7fb2f0"
        } else if doppler < 0.9 {
            "#e58a7a"
        } else {
            "#f2f2f2"
        };
        let _ = writeln!(
            s,
            "<circle cx=\"{x:.2}\" cy=\"{y:.2}\" r=\"{size:.2}\" fill=\"{colour}\"/>"
        );
    }
    w(
        &mut s,
        format!(
            "<path d=\"M{c} {:.1} l-4 7 h8 z\" fill=\"#ffd166\"/>\n",
            c - 4.0
        ),
    );
    w(
        &mut s,
        format!(
            "<text x=\"{c}\" y=\"{:.1}\" fill=\"#555\" text-anchor=\"middle\">\u{25B2} centre: ahead. Rim: behind.</text>\n",
            SIZE - 4.0
        ),
    );
    s.push_str("</svg>\n");
    Ok(s)
}

pub fn figures() -> Vec<Figure> {
    SPEEDS
        .iter()
        .enumerate()
        .map(|(i, &b)| (format!("l06-sky-{}", i + 1), sky(b)))
        .collect()
}
