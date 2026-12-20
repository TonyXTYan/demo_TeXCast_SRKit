// Geometry in the same units as the accompanying calculations.
// Each scene is drawn in a 256 x 184 viewBox and uses the reader's colour palette.
function courseScenes(g, gamma) {
  const {sin,cos,sqrt,PI,acos,acosh}=Math;
  const line=(x,y,u,w,c='axis',dash='')=>
    '<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+w+'" stroke="var(--'+c+')" stroke-dasharray="'+(dash||'none')+'"/>';
  const point=(x,y,c='blue',r=4)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="var(--'+c+')" />';
  const label=(x,y,s,c='ink',a='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+a+'" fill="var(--'+c+')">'+s+'</text>';
  function trace(x,y,c='blue',n=80) {
    let path='';
    for(let i=0;i<=n;i++) path+=(i?' L':'M')+x(i/n)+' '+y(i/n);
    return '<path d="'+path+'" fill="none" stroke="var(--'+c+')" />';
  }
  const stars=Array.from({length:400},(_,i)=>{
    const az=PI*(3-sqrt(5))*i;
    return [1-2*(i+.5)/400,cos(az),sin(az)];
  });
  const tripTime=d=>2*acosh(1+g*d/2)/g;
  const horizon=1/g;
  return [
    v=>{
      const x=45+140*v;
      return line(45,156,185,16,'sun','5 4')+line(45,156,45,16,'home')+
        line(45,16,185,16,'grid')+line(45,156,x,16,'blue')+
        line(45,156,185,156)+point(x,16)+
        Array.from({length:Math.floor(10/gamma(v))},(_,i)=>{
          const k=(i+1)*14*gamma(v);
          return point(45+v*k,156-k,'blue',2.7);
        }).join('')+label(35,20,'10','home','end')+label(35,160,'0','muted','end')+
        label(197,24,'Light','sun','start')+label(115,177,'Distance (ly)')+
        label(18,87,'yr','home')+label(185,177,'10','muted');
    },
    v=>{
      const l=gamma(v)*(2+3*v),r=gamma(v)*(2-3*v);
      const Y=t=>136-7.1*t;
      return line(45,136,241,136,'axis','3 3')+line(69,19,69,157,'grid')+line(205,19,205,157,'grid')+
        label(69,179,'Left')+label(205,179,'Right')+label(30,140,'0','muted')+
        label(30,29,'t′ (yr)','muted')+line(69,Y(l),205,Y(r),'home','5 3')+
        point(69,Y(l),'sun',5)+point(205,Y(r),'sun',5)+
        label(69,Y(l)-9,l.toFixed(2))+label(205,Y(r)-9,r.toFixed(2));
    },
    v=>{
      // Heights are normalized to the full home duration, 6/v.
      const x=64+72*v, y=72*v*v;
      return line(64,16,64,160,'home')+line(64,160,x,88,'blue')+line(x,88,64,16,'blue')+
        line(x,88,64,88-y,'rose','4 3')+line(x,88,64,88+y,'rose','4 3')+
        point(64,88-y,'rose')+point(64,88+y,'rose')+point(x,88)+
        label(x+9,93,'Turn','blue','start')+label(64,179,'Home','home')+
        label(54,85-Math.max(8,y),(3/v+3*v).toFixed(2),'rose','end')+
        label(54,96+Math.max(8,y),(3/v-3*v).toFixed(2),'rose','end')+
        label(147,177,'Years','muted');
    },
    u=>{
      const X=x=>36+x*34,Y=t=>164-34*t;
      const x=t=>Math.hypot(horizon,t)-horizon;
      const meet=u<horizon ? (1/(1-g*u)-(1-g*u))/(2*g) : Infinity;
      const t=Math.min(meet,4.35);
      const c=u<horizon?'sun':'axis';
      return line(X(0),Y(0),X(0),Y(4.35),'blue')+
        line(X(0),Y(horizon),X(4.35-horizon),Y(4.35),'ink','6 4')+
        trace(f=>X(x(f*4.35)),f=>Y(f*4.35),'rose')+
        line(X(0),Y(u),X(t-u),Y(t),c)+point(X(0),Y(u),c)+
        (meet<=4.35?point(X(t-u),Y(t),'sun',5):'')+
        label(36,177,'Home','blue')+label(201,24,'Ship','rose')+
        label(248,151,meet<=4.35?'Received':isFinite(meet)?'Meets later':'Misses','muted','end');
    },
    z=>{
      const X=k=>33+k*29.5,Y=k=>153-3.75*tripTime(10**k);
      let s=line(33,20,33,153)+line(33,153,240,153);
      for(let i=0;i<4;i++){
        s+=line(33,153-i*37.5,240,153-i*37.5,'grid')+label(26,157-i*37.5,i*10,'muted','end');
      }
      return s+label(33,18,'Ship years','muted','start')+label(47,177,'1 ly')+label(240,175,'10 million ly','muted','end')+
        trace(u=>X(u*7),u=>Y(u*7),'accent')+line(X(z),153,X(z),Y(z),'rose','3 3')+point(X(z),Y(z),'rose',5);
    },
    v=>{
      // Same Fibonacci sky, aberration and Doppler law as figures/src/l06.rs.
      let s='<circle cx="128" cy="92" r="88" fill="#10131a"/><circle cx="128" cy="92" r="44" stroke="#485266" fill="none"/>';
      for(const [mu,c,b] of stars) {
        const r=88*acos((mu+v)/(1+v*mu))/PI,d=gamma(v)*(1+v*mu);
        s+='<circle cx="'+(128+r*c).toFixed(2)+'" cy="'+(92-r*b).toFixed(2)+'" r="'+Math.max(.48,.86+.52*Math.log(d)).toFixed(2)+'" fill="'+(d>1.1?'#7fb2f0':d<.9?'#e58a7a':'#f2f2f2')+'"/>';
      }
      const r=88*acos(v)/PI;
      return s+'<circle cx="128" cy="92" r="'+r+'" fill="none" stroke="#ffd166" stroke-dasharray="3 3"/><circle cx="'+(128+r)+'" cy="92" r="3" fill="#ffd166"/>';
    },
    r=>{
      const k=sqrt(1+g*r),v=sqrt(1-1/(k*k)),R=73*sqrt(r/200);
      const X=t=>120+R*cos(t), Y=t=>91-R*sin(t);
      return '<circle cx="120" cy="91" r="'+R+'" stroke="var(--grid)" fill="none"/>'+
        trace(t=>X(2*v*t),t=>Y(2*v*t),'blue')+line(120,91,X(0),Y(0),'sun')+
        line(120,91,X(2*v),Y(2*v),'sun')+point(120,91,'ink')+point(X(0),Y(0))+point(X(2*v),Y(2*v))+
        label(120,179,'Centre relay','muted')+label(205,97,'Send','blue','start')+label(13,20,'Receive','blue','start');
    },
    t=>{
      const series=[['Telescope',t/2,'sun'],['Galaxy',1.25*t,'home'],['Ship',.8*t,'blue'],['Radar',t<=2.5?.8*t:2*t-3,'rose']];
      return series.map(([s,d,c],i)=>{
        const y=23+i*38;
        return label(75,y+5,s,c,'end')+line(86,y,246,y,'grid')+line(86,y,86+32*d,y,c)+point(86+32*d,y,c);
      }).join('')+label(86,170,'0','muted')+label(244,170,'5 yr','muted','end');
    }
  ];
}
