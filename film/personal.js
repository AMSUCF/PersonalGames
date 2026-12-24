import * as T from '../js/vendor/three.module.js';
import {ease} from './shared.js';
import {portal} from './portal.js';
import {birthday} from './birthday.js';
import {abyss} from './abyss.js';
import {shop} from './shop.js';

async function source(name){
  const url='images/'+name+'.png';
  const map=await new T.TextureLoader().loadAsync(window.filmAssets?.[url]??url);
  map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter;
  return map;
}
export async function gallery(){
  const maps=await Promise.all(['two-memories','unread-sea','shellf-life'].map(source));
  const shots=[birthday(maps[0]),abyss(),shop()];
  const entrances=shots.map(({scene},i)=>portal(scene,maps[i],[0,3,4][i],
    [[.522,.735],[.319,.47],[.54,.5]][i],[2.01,3.41,2.92][i]));
  const exits=shots.slice(0,2).map(({scene},i)=>portal(scene,maps[i+1],i+1));
  const film={update(t){
    const i=t<14?0:t<27?1:2,local=t-[0,14,27][i];
    const shot=shots[i];
    film.scene=shot.scene;film.camera=shot.camera;
    shot.update(local);
    entrances[i](local,1-ease(i===0?1.99:1.05,i===0?3.88:2.9,local));
    const left=[14,13,14][i]-local;
    exits[i]?.(local, ease(-.81,0,-left));
  }};
  return film;
}
