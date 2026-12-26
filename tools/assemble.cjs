// Combine silent adjacent reels without re-encoding. Add the existing
// soundtrack just once, so AAC priming cannot introduce gaps between reels.
const {execFileSync}=require('node:child_process');
const {mkdtempSync,writeFileSync,rmSync,existsSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {resolve,join}=require('node:path');
const assert=require('node:assert/strict');
const [dest,...files]=process.argv.slice(2);
function inspect(file){
  return JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams','-show_chapters',file]));
}
async function main(){
  if(!files.length||!dest)throw Error('Usage: node tools/assemble.cjs final.mp4 01.mp4 02.mp4 ...');
  if(existsSync(dest))throw Error('Destination exists: '+dest);
  const {duration,chapters}=await import('../film/timeline.js');
  let frames=0,rate,size;
  const source=files.map(f=>{
    const file=resolve(f),{streams}=inspect(file);
    const v=streams.find(s=>s.codec_type==='video');
    const info=[v.codec_name,v.width,v.height,v.pix_fmt,v.time_base,v.r_frame_rate];
    if(!size){
      size=info;
      const [a,b]=v.r_frame_rate.split('/').map(Number);rate=a/b;
    }
    assert.deepEqual(info,size,'The reels must have identical video formats');
    assert.equal(+v.start_time,0);
    assert(Math.abs(v.duration*rate-v.nb_frames)<.001);
    frames+=+v.nb_frames;
    return "file '"+file.replaceAll("'","'\\''")+"'\nduration "+v.duration+'\n';
  }).join('');
  assert.equal(frames,rate*duration);
  const meta=[';FFMETADATA1','title=Personal Games?','artist=Anastasia Salter',
    'comment=Distant Coding and the Future of Procedural Authorship'];
  for(const [i,[start,name,,,year]] of chapters.entries()){
    const end=chapters[i+1]?.[0]??duration;
    meta.push('[CHAPTER]','TIMEBASE=1/1000','START='+start*1000,'END='+end*1000,
      'title='+(year?year+' · ':'')+name);
  }
  const scratch=mkdtempSync(join(tmpdir(),'mla-mux-'));
  try{
    const reels=join(scratch,'concat.txt'),track=join(scratch,'chapters.txt');
    writeFileSync(reels,source);
    writeFileSync(track,meta.join('\n')+'\n');
    execFileSync('ffmpeg',['-loglevel','error','-n','-f','concat','-safe','0','-i',reels,
      '-i',resolve(__dirname,'../film/score.m4a'),'-f','ffmetadata','-i',track,
      '-map','0:v:0','-map','1:a:0','-map_metadata','2','-map_chapters','2',
      '-c','copy','-movflags','+faststart',dest],{stdio:'inherit'});
  }finally{rmSync(scratch,{recursive:true})}
  const out=inspect(dest);
  for(const type of ['video','audio']){
    const s=out.streams.find(s=>s.codec_type===type);
    assert.equal(+s.start_time,0);
    assert.equal(+s.duration,duration);
    if(type==='video')assert.equal(+s.nb_frames,frames);
  }
  assert.deepEqual(out.chapters.map(c=>+c.start_time),chapters.map(c=>c[0]));
  console.log(size[1]+'×'+size[2],rate+' fps',frames+' frames',duration+' seconds',chapters.length+' chapters');
}
main().catch(e=>{console.error(e);process.exitCode=1});
