// Render the Three.js timeline off the playback clock. Render frames at a
// fixed cadence, even when software GL takes longer than real time.
const {chromium}=require('playwright');
const {spawn,execFileSync}=require('node:child_process');
const {once}=require('node:events');
const {resolve}=require('node:path');
const {existsSync}=require('node:fs');
const fps=Number(process.env.FPS||24),width=Number(process.env.WIDTH||1920);
const base=process.env.URL||'http://127.0.0.1:8000/';
const [from,to,output]=process.argv.slice(2);
const start=Number(from),end=Number(to);
const silent=process.env.SILENT==='1';

async function main(){
  const {duration}=await import('../film/timeline.js');
  if(!output||!(start>=0&&end>start&&end<=duration)||![start*fps,end*fps,fps,width/32].every(Number.isInteger)||fps<1||width<32)
    throw Error('Usage: node tools/render.cjs 0 480 output.mp4. Use a width divisible by 32 and whole frame numbers.');
  if(existsSync(output))throw Error('Output file already exists: '+output);
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader']
  });
  let encoder,done;
  try{
    const p=await browser.newPage();
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await p.route(base+'render',r=>r.fulfill({contentType:'text/html',body:'<canvas></canvas>'}));
    await p.goto(base+'render');
    await p.evaluate(async w=>{
      const {prepare,studio}=await import('./film/studio.js');
      await prepare();
      const canvas=document.querySelector('canvas');
      const movie=studio(canvas,false);
      movie.resize(w,w*9/16);
      canvas.addEventListener('webglcontextlost',()=>{window.lost=true});
      window.capture=async t=>{
        await movie.draw(t);
        if(window.lost)throw Error('WebGL context lost');
        return canvas.toDataURL('image/jpeg',.98).split(',')[1];
      };
    },width);
    const audio=silent?[]:['-ss',String(start),'-i',resolve(__dirname,'../film/score.m4a')];
    encoder=spawn('ffmpeg',['-loglevel','error','-n','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-',
      ...audio,'-t',String(end-start),'-c:v','libx264','-preset','fast','-threads','2','-crf','17','-g',String(2*fps),
      '-vf','scale=in_color_matrix=bt601:out_color_matrix=bt709:out_range=tv','-pix_fmt','yuv420p',
      '-color_trc','bt709','-color_primaries','bt709','-colorspace','bt709',
      '-c:a','copy','-movflags','+faststart',output],{stdio:['pipe','inherit','inherit']});
    done=once(encoder,'exit');
    for(let frame=start*fps;frame<end*fps;frame++){
      const data=await p.evaluate(t=>window.capture(t),frame/fps);
      if(errors.length)throw Error(errors.join('\n'));
      if(!data||encoder.exitCode!==null)throw Error('Frame capture or encoding failed');
      if(!encoder.stdin.write(Buffer.from(data,'base64')))await once(encoder.stdin,'drain');
      if(frame%(fps*5)===0)console.log(new Date().toISOString(),frame/fps);
    }
  }finally{
    encoder?.stdin.end();
    await browser.close();
  }
  if((await done)[0]!==0)throw Error('Encoding failed');
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams',output]));
  const video=probe.streams.find(s=>s.codec_type==='video');
  // Convert the endpoints before subtraction. A reel can start on any
  // frame, including a frame whose time is a recurring fraction.
  if(+video.nb_frames!==end*fps-start*fps||Math.abs(+video.duration-(end-start))>1e-5)
    throw Error('Unexpected frame count or duration');
  console.log(output,video.nb_frames,'frames',video.duration,'seconds');
}
main().catch(e=>{console.error(e);process.exitCode=1});
