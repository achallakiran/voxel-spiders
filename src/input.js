// Independent input sources and edge queue. Consume at most one transition per physics tick.
export class InputManager {
 constructor(){this.keys=new Set();this.swings=new Set();this.looks=new Map();this.touchMove={x:0,y:0};this.jid=null;this.edges=[];this.actions=[];this.simHeld=false;this.actualHeld=false;}
 syncSwing(){let held=this.swings.size>0||this.keys.has('KeyF');if(held!==this.actualHeld){this.actualHeld=held;this.edges.push(held);}}
 keyDown(code){if(this.keys.has(code))return;this.keys.add(code);this.syncSwing();if(code==='Space')this.action('jump');if(code==='KeyE')this.action('trick');}
 keyUp(code){this.keys.delete(code);this.syncSwing();}
 swingDown(id){this.swings.add(id);this.syncSwing();}
 swingUp(id){this.swings.delete(id);this.syncSwing();}
 action(name){if(this.actions.length<12)this.actions.push(name);}
 next(){if(this.edges.length)this.simHeld=this.edges.shift();let action=this.actions.shift();return {swing:this.simHeld,jump:action==='jump',trick:action==='trick'};}
 clear(){this.keys.clear();this.swings.clear();this.looks.clear();this.jid=null;this.touchMove.x=this.touchMove.y=0;this.edges.length=0;this.actions.length=0;this.simHeld=this.actualHeld=false;}
}
