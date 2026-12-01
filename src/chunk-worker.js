import {generateChunk} from './chunk-data.js?v=050';
self.onmessage=({data:m})=>{try{const groups=generateChunk(m.ix,m.iz,m.lod);self.postMessage({...m,groups},groups.map(g=>g.data.buffer));}catch(e){self.postMessage({...m,error:String(e)});}};
