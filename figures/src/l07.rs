//! Lesson 7, flying in circles: a circular orbit of 100 light-years held at one gravity, from
//! srkit-core's `CircularOrbit`. Written as LaTeX macros for the slide text.

use srkit_core::orbit::CircularOrbit;
use srkit_edu::Error;

use crate::{
    l05::{num, one_g},
    Figure,
};

fn orbit() -> Result<String, Error> {
    let o = CircularOrbit::from_radius_acceleration(100.0, one_g());
    let (lo, hi) = o.doppler_range();
    if !(o.gamma.is_finite() && lo > 0.0) {
        return Err(Error::NonFinite);
    }
    Ok(format!(
        "% Made by figures/src/l07.rs from srkit-core (CircularOrbit): do not edit.\n\
         \\newcommand\\OrbitSpeed{{{}}}\n\\newcommand\\OrbitGamma{{{}}}\n\
         \\newcommand\\OrbitLap{{{}}}\n\\newcommand\\OrbitLapShip{{{}}}\n\
         \\newcommand\\OrbitFast{{{}}}\n",
        num(o.beta, 4),
        num(o.gamma, 1),
        num(o.period, 0),
        num(o.lap_tau, 1),
        num(hi, 1),
    ))
}

pub fn figures() -> Vec<Figure> {
    vec![("l07-orbit.tex".into(), orbit())]
}
