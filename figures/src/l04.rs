//! Lesson 4, acceleration and horizons: srkit-edu's Rindler chase at one gravity.

use srkit_edu::{rindler_chase_diagram, Theme};

use crate::Figure;

/// Every figure of lesson 4.
pub fn figures(theme: Theme) -> Vec<Figure> {
    vec![(
        "l04-rindler".into(),
        rindler_chase_diagram(1.0323).map(|mut d| d.theme(theme).render()),
    )]
}
