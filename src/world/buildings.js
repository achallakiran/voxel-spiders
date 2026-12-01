// All structural boxes are authored once and consumed by both renderer and physics.
export const templates=[
 ['Art Deco',0xb9a38b,0xe4cda7,'deco'],['Glass tower',0x42677e,0x9bbbc8,'glass'],['Stepped tower',0xa5a6a5,0xd3d9d5,'stone'],['Twin tower',0x547583,0xa9b9bb,'glass'],['Corporate HQ',0x69848d,0xc2d1d1,'glass'],
 ['Brownstone',0x8e5541,0xc18e6d,'brick'],['Brick apartments',0xa46c52,0xd4a17c,'brick'],['Luxury apartments',0xc5b7a0,0xe2d6c2,'stone'],['Terraced apartments',0xa99c87,0xd4c5a9,'stone'],['Residential tower',0xa28b76,0xd2c3ad,'brick'],
 ['Shopping complex',0xaaa8a0,0xe0d0b7,'retail'],['Hotel',0xc4a88b,0xe7cfa9,'deco'],['Restaurant block',0x9a654f,0xd7af86,'retail'],['Office building',0x778994,0xb4c2c5,'glass'],['Theatre',0x876776,0xd8af83,'retail'],
 ['Clock tower',0xaa947b,0xe3cba7,'deco'],['Museum',0xbdb5a1,0xe1d5b8,'stone'],['Cathedral-inspired',0x9e9b95,0xcac4af,'stone'],['Warehouse',0x8a7161,0xb6a08b,'industrial'],['Parking complex',0x9a9b93,0xc7c9be,'industrial']
];
export function structures(type,w,d,h,spawn=false){
 const a=[];const add=(x,z,y0,y1,ww,dd,role='body')=>{if(y1-y0>.1)a.push({x,z,y0,y1,w:ww,d:dd,role});};
 const tier=(y0,y1,sw=1,sd=sw,x=0,z=0,role='body')=>add(x*w,z*d,y0*h,y1*h,w*sw,d*sd,role);
 if(spawn){tier(0,1);return a;}
 switch(type){
 case 0:tier(0,.59);tier(.59,.84,.71);tier(.84,.96,.43);tier(.96,1,.13,.13,0,0,'crown');break;
 case 1:tier(0,.18);tier(.18,.88,.86,.83,.035,0);tier(.88,1,.68,.60,.07,0);break;
 case 2:tier(0,.46);tier(.46,.74,.77,.8,-.07,.05);tier(.74,1,.48,.58,-.16,.1);break;
 case 3:tier(0,.28);tier(.28,1,.43,.72,-.25,0);tier(.28,.86,.43,.72,.25,0);break;
 case 4:tier(0,.20);tier(.20,1,.7,.88,.12,0);tier(.20,.49,.21,.7,-.36,0);break;
 case 5:tier(0,.83,.91,1);tier(.83,1,.62,.68,0,-.09);break;
 case 6:tier(0,.94);tier(.94,1,.7,.64,0,0);break;
 case 7:tier(0,.25);tier(.25,.82,.87);tier(.82,1,.67,.72,0,0);break;
 case 8:tier(0,.4);tier(.4,.69,.78,.83,-.08,0);tier(.69,1,.51,.64,-.19,0);break;
 case 9:tier(0,.16);tier(.16,.92,.83,.83);tier(.92,1,.58,.58);break;
 case 10:tier(0,.56);tier(.56,1,.73,.65,0,-.1);break;
 case 11:tier(0,.22);tier(.22,.88,.82,.83);tier(.88,1,.63,.63);break;
 case 12:tier(0,.54);tier(.54,1,.72,.7,-.09,-.08);break;
 case 13:tier(0,.18);tier(.18,1,.9,.78,0,.08);break;
 case 14:tier(0,.74);tier(.74,.9,.66,.73,0,-.04);tier(.9,1,.23,.29,0,-.04,'crown');break;
 case 15:tier(0,.43);tier(.43,.88,.42,.42);tier(.88,.96,.32,.32);tier(.96,1,.16,.16,0,0,'crown');break;
 case 16:tier(0,.58);tier(.58,.88,.7,.68);tier(.88,1,.4,.43,0,0,'crown');break;
 case 17:tier(0,.65,.8,1);tier(.65,.78,.56,.85);tier(.78,1,.22,.25,-.23,.30,'crown');tier(.78,1,.22,.25,.23,.30,'crown');break;
 case 18:tier(0,.69);tier(.69,.84,.76,.86);tier(.84,1,.12,.12,.33,-.29,'crown');break;
 case 19:tier(0,.90);tier(.90,1,.41,.49,.24,-.2);break;
 }
 return a;
}
export function rooftopBoxes(parts,spawn=false,type=0){
 if(spawn)return [];const top=parts.filter(p=>p.role==='body').sort((a,b)=>b.y1-a.y1)[0];if(!top||top.w<8||top.d<8)return [];
 const y=top.y1;let a=[{x:top.x-top.w*.23,z:top.z+top.d*.20,y0:y,y1:y+1.35,w:2.8,d:2.1,role:'hvac'}];
 if([5,6,7,8,9,12,18].includes(type))a.push({x:top.x+top.w*.20,z:top.z-top.d*.19,y0:y,y1:y+3.2,w:2.6,d:2.6,role:'tank'});
 else a.push({x:top.x+top.w*.19,z:top.z-top.d*.19,y0:y,y1:y+2.6,w:3.1,d:3.0,role:'access'});
 return a;
}
