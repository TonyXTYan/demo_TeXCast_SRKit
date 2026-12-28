#!/usr/bin/env python3
"""Independent high-precision fixture. Solve the two turning-point energy
relations and integrate the factored radial polynomial in r, not Darwin's
time formula. All units geometrised km except reported seconds. MIT."""
import json
import mpmath as mp
from pathlib import Path
mp.mp.dps = 75
C=mp.mpf('299792.458')
M=mp.mpf('1.4')*mp.mpf('1.3271244e20')/(mp.mpf('299792458')**2)/1000
AU=mp.mpf('149597870.7')
cases=[]
for a,p in [(AU,mp.mpf(100)),(mp.mpf(10000),mp.mpf(100)),(mp.mpf(1000),mp.mpf(100)),(mp.mpf(300),mp.mpf(100))]:
    f=lambda r:1-2*M/r
    # E² = f(r)(1 + L²/r²) at the two turning points.
    L2=(f(a)-f(p))/(f(p)/p**2-f(a)/a**2)
    L=mp.sqrt(L2)
    E2=f(a)*(1+L2/a**2)
    E=mp.sqrt(E2)
    r3=1/(1/(2*M)-1/p-1/a)
    # F(r)=(1-E²)(r_a-r)(r-r_p)(r-r_3)/r³.
    radius=lambda eta:p+(a-p)*mp.sin(eta/2)**2
    # r=p+(a-p)sin²(eta/2), dr/deta cancels sqrt((r_a-r)(r-r_p)).
    proper=lambda eta:mp.sqrt(radius(eta)**3/((1-E2)*(radius(eta)-r3)))/C
    excess=lambda eta:proper(eta)*(E/f(radius(eta))-1)
    angle=lambda eta:C*proper(eta)*L/radius(eta)**2
    def quad(fn,eta):
        # Split close to periapses for very eccentric cases.
        eta0=mp.mpf(1)/2*mp.atan(mp.sqrt(p/a))
        x=eta0
        knots=[mp.mpf(0)]
        while x<eta:
            knots.append(x);x*=2
        knots.append(eta)
        return mp.quad(fn, knots) if eta>0 else mp.mpf(0)
    sampled=[]
    for frac in [0,mp.mpf('0.0000001'),mp.mpf('0.00001'),mp.mpf('0.0001'),mp.mpf('0.001'),mp.mpf('0.01'),mp.mpf('.1'),mp.mpf('.25'),mp.mpf('.5'),mp.mpf('.75'),mp.mpf('.99'),1]:
        eta=mp.pi*frac;r=radius(eta)
        ur=mp.sqrt(max(mp.mpf(0),(1-E2)*(a-r)*(r-p)*(r-r3)/r**3))
        sampled.append(dict(eta=float(eta),radiusKm=float(r),outboundBetaRadial=float(ur/E),betaTangential=float(L*mp.sqrt(f(r))/(E*r)),fromPeriProperSeconds=float(quad(proper,eta)),fromPeriCoordinateExcessSeconds=float(quad(excess,eta)),fromPeriAzimuthRad=float(quad(angle,eta))))
    half=sampled[-1]
    cases.append(dict(apoapsisKm=float(a),periapsisKm=float(p),energy=float(E),angularMomentumKm=float(L),properPeriodSeconds=2*half['fromPeriProperSeconds'],coordinateExcessPeriodSeconds=2*half['fromPeriCoordinateExcessSeconds'],azimuthPeriodRad=2*half['fromPeriAzimuthRad'],samples=sampled))
Path(__file__).with_name('orbit-oracle.json').write_text(json.dumps(dict(source='75-decimal mpmath turning-point/radial-factor integral; not GRKit',massKm=float(M),cases=cases),indent=2)+'\n')
print('wrote',sum(len(c['samples']) for c in cases),'high-precision samples')
