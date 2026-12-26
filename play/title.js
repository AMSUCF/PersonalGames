import {box,glow,star,letter,sin,cos,round} from './art.js';
import {boat,island,coast,foam,monster} from './sea.js';

// A two-tone hand-lettered sign, with the same stamp on the boat's flag.
const face={
 R:['######.','#######','##...##','##...##','#######','######.','##.##..','##..##.','##..###','##...##'],
 e:['.####.','######','##..##','######','##....','######','.####.'],
 p:['#####.','######','##..##','##..##','##..##','######','#####.','##....','##....','##....'],
 l:['##','##','##','##','##','##','##','##','##','##'],
 y:['##..##','##..##','##..##','##..##','##..##','######','.#####','....##','.#####','.####.'],
 T:['########','########','...##...','...##...','...##...','...##...','...##...','...##...','...##...','...##...'],
 o:['.####.','######','##..##','##..##','##..##','######','.####.'],
 m:['########.','#########','##..##.##','##..##.##','##..##.##','##..##.##','##..##.##'],
 r:['##.###','######','###...','##....','##....','##....','##....'],
 w:['##.....##','##.....##','##..#..##','##.###.##','#########','.#######.','.##...##.']
};
function word(c,text,x,y,k,colors){
  const pts=[];
  for(const letter of text){
    const rows=face[letter];
    rows.forEach((row,j)=>{
      for(let i=0;i<row.length;i++)if(row[i]==='#'){
        const v=j+('RTl'.includes(letter)?0:3);
        pts.push([x+i*k,y+v*k,v,!rows[j-1]||rows[j-1][i]!=='#',!rows[j+1]||rows[j+1][i]!=='#']);
      }
    });
    x+=k*(rows[0].length+1);
  }
  for(const [dy,pad,ink] of [[4,2,'#170f31'],[0,2,'#170f31'],[3,1,'#87365b'],[1,1,'#54244a']]){
    for(const [u,v] of pts)box(c,ink,u-pad,v+dy-pad,k+2*pad,k+2*pad);
  }
  for(const [u,v,j,above,below] of pts){
    box(c,colors[j<6?0:j<8?1:2],u,v,k,k);
    if(above)box(c,colors[3],u,v,k);
    if(below)box(c,colors[4],u,v+k-1,k);
  }
}
export function titleSign(c){
  c.imageSmoothingEnabled=false;
  word(c,'Reply',9,4,5,['#fff6cf','#ffe9b3','#ffd296','#ffffff','#f9846a']);
  word(c,'Tomorrow',8,72,4,['#ffda65','#ffbd4d','#ff944b','#fff6a8','#f45153']);
  c.save();c.translate(204,40);c.rotate(-.19);
  for(let i=0;i<3;i++){
    for(const d of [-1,1]){
      box(c,'#532353',d*(30+i*4)-7,-8+i*7,14,4);
      box(c,'#ff9b76',d*(30+i*4)-7,-9+i*7,14,3);
    }
  }
  letter(c,0,0,3);
  c.restore();
  star(c,236,21,'#fffdcc',3);star(c,178,17,'#ffb65b',1);
}

function shoal(c,w,h,t,front){
  const ink=front?['#101537','#122150','#193267','#254a80','#5c83be']:['#211c55','#222665','#373b88','#474794','#ff9f9e'];
  const height=h*(front?.922:.82);
  for(let j=0;j<2;j++){
    const v=height+h*(front?.07:.06)*j;
    const k=front?1:0;
    for(let x=0;x<w+2;x+=2){
      const a=x*.04+t*.84*(j?.8:1)+j*7+k;
      const y=round(v+sin(a)*5+sin(x*.09+t*1.6)*2+cos(x*.2+j*4+t)*1.2);
      box(c,ink[3],x,y,2,h);
      box(c,ink[2],x,y+2,2,h);
      box(c,ink[j?0:1],x,y+3+sin(a*7)*2,2,h);
      if((x*13%31)>20)box(c,ink[4],x,y,2);
      if((x*11%103)>100)star(c,x,y-2,'#fff0ae');
    }
  }
}
function mailArc(c,x,y,k,t){
  const curve=u=>[x+k*(101*u-91),y-(25+sin(u*2.7)*27+u*24)*k];
  for(let i=0;i<85;i++){
    const f=(i/85+t*.12)%1;
    const [u,v]=curve(f);
    box(c,i%6===0?'#fffbb5':'#ffda9580',u,v+sin(i*31+t)*2,i%8===0?2:1);
  }
  for(let i=0;i<3;i++){
    const progress=(i/3+t*.097)%1,[u,v]=curve(progress);
    const r=Math.min(1,progress*10,(1-progress)*10);
    c.save();c.translate(u,v);c.rotate(.25*sin(t*2+i*3)-.35);
    c.scale(k*r,k*r);letter(c,0,0);c.restore();
  }
}

export function titleScene(c,w,h,p){
  const tall=w/h<1.05;
  const k=Math.min(w/(tall?244:476),h/(tall?398:280));
  const base=tall?.705:.642;
  const sky=coast(w,h,p.palette,base,tall?.34:.675,k*(tall?1.16:1.24));
  const x=w*(tall?.79:.867);
  return (t,look)=>{
    const dx=look.x*4,dy=look.y*2;
    const y=sky(c,t,0,dx*.6);
    island(c,x-dx,y+8,1.16*k,p.shore,t,p.syllabus);
    const sx=w*(tall?.45:.67)+dx+sin(t*.62)*4;
    const sy=h*(tall?.81:.788)+3*cos(t*2.26)+dy;
    if(!tall)mailArc(c,sx,sy,k*.98,t);
    shoal(c,w,h,t,false);
    for(let i=0;i<3;i++){
      const a=t*1.5+i*2;
      const u=(tall?.84:.14)*w+28*i*k+sin(a)*4-16;
      box(c,'#fffac2dd',u,sy-14+sin(i+t)*6,2,2);
      if(i!==2)star(c,u,sy-14+sin(i+t)*6,'#ffe6a2',1);
    }
    foam(c,sx-30*k,sy+2,45*k,t,1.2*k);
    glow(c,sx,sy-21*k,62*k,'#ff8c473b');
    boat(c,sx,sy,1.52*k,t,p,.044*sin(2.26*t));
    foam(c,sx+42*k,sy+4*k,34*k,t,1.17*k);
    if(!tall){
      const mx=w*.22-dx*2-7+8*cos(.43*t);
      monster(c,mx,h*.935+sin(t*1.52)*2,1.7*k,t);
      foam(c,mx,h*.92,21*k,t,1.2,false);
    }
    shoal(c,w,h,t,true);
    for(let i=0;i<10;i++){
      const x=w*.65+sin(i*16.1+.53*t)*w*.19;
      const v=h*(.82+.12*cos(t*1.66+i*58));
      if(sin(t*2+i)>.56)star(c,x,v,i%2?'#ffc07e':'#95efff',1);
    }
    if(tall)return;
    // A few more stamps crest the foreground waves.
    const u=t*.4;
    c.save();c.translate(w*.91+cos(u)*3,h*.87+sin(u*4)*3);c.rotate(.37*cos(t));c.scale(k,k);
    letter(c,0,0,1);c.restore();
  };
}
