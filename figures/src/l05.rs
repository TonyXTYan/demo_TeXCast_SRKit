//! Lesson 5, across the galaxy: how long a flip-and-burn ride at one gravity takes, for the
//! traveller and for the galaxy, from srkit-core's closed-form `FlipBurn`. Written as a LaTeX
//! table, so the numbers on the slide are the ones SR Kit computes.

use srkit_core::{
    trip::FlipBurn,
    units::{G0, JULIAN_YEAR, LIGHT_YEAR},
};
use srkit_edu::Error;

use crate::Figure;

/// One gravity in light-years per year squared.
pub fn one_g() -> f64 {
    G0 * JULIAN_YEAR * JULIAN_YEAR / LIGHT_YEAR
}

/// A number with thousands separators (LaTeX `{,}`) and `digits` decimals.
pub fn num(x: f64, digits: usize) -> String {
    let s = format!("{x:.digits$}");
    let (int, frac) = s.split_once('.').map_or((s.as_str(), ""), |(a, b)| (a, b));
    let mut out = String::new();
    for (i, c) in int.chars().enumerate() {
        if i > 0 && (int.len() - i) % 3 == 0 {
            out.push_str("{,}");
        }
        out.push(c);
    }
    if !frac.is_empty() {
        out.push('.');
        out.push_str(frac);
    }
    out
}

fn trips() -> Result<String, Error> {
    let g = one_g();
    let rows = [
        ("Proxima Centauri", 4.2465),
        ("Galactic centre", 26_000.0),
        ("Far side", 100_000.0),
        ("Andromeda", 2.5e6),
    ];
    let mut tex = String::from(
        "% Made by figures/src/l05.rs from srkit-core (FlipBurn): do not edit.\n\
         \\begin{tabular}{@{}lrrr@{}}\n\
         \\textbf{To} & \\textbf{Distance (ly)} & \\textbf{Ship (yr)} & \\textbf{Galaxy (yr)}\\\\\n\\hline\n",
    );
    for (name, d) in rows {
        let ride = FlipBurn::new(d, g).map_err(|_| Error::NonFinite)?;
        let digits = if d < 10.0 { 2 } else { 0 };
        tex.push_str(&format!(
            "{name} & {} & {} & {}\\\\\n",
            num(d, digits),
            num(ride.tau, 1),
            num(ride.t, if d < 10.0 { 1 } else { 0 }),
        ));
    }
    tex.push_str("\\end{tabular}\n");
    Ok(tex)
}

pub fn figures() -> Vec<Figure> {
    vec![("l05-trips.tex".into(), trips())]
}
