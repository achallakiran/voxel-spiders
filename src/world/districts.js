export function rng(x,z){let h=Math.imul(x+731,374761393)^Math.imul(z+541,668265263);return ()=>{h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}}
export const districts=[
 {name:'financial',min:72,max:136,types:[0,1,2,3,4]},
 {name:'residential',min:34,max:60,types:[5,6,7,8,9]},
 {name:'commercial',min:40,max:83,types:[10,11,12,13,14]},
 {name:'entertainment',min:34,max:76,types:[14,11,10,13,16]},
 {name:'industrial',min:32,max:48,types:[18,19,13,6]},
 {name:'civic',min:35,max:77,types:[15,16,17,10,8]}
];
const mod=(a,n)=>((a%n)+n)%n;
export function districtAt(ix,iz){
 // Seeded nearest district centers, with a coherent central arrangement.
 let rx=Math.floor(ix/5),rz=Math.floor(iz/5),best=Infinity,kind=0;
 for(let z=rz-1;z<=rz+1;z++)for(let x=rx-1;x<=rx+1;x++){let r=rng(x+111,z-93),cx=x*5+1+r()*3,cz=z*5+1+r()*3,d=(ix-cx)**2+(iz-cz)**2;if(d<best){best=d;kind=mod(x*3+z*5+Math.floor(r()*6),6);}}
 if(Math.abs(ix)<=3&&Math.abs(iz)<=3){if(iz<=-2)kind=0;else if(ix<=-2)kind=1;else if(ix>=2&&iz>=1)kind=3;else if(iz>=2)kind=5;else kind=2;}
 return districts[kind];
}
