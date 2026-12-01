// Independent input sources and edge queue. Consume at most one transition per physics tick.
export class InputManager {
 constructor(){this.keys=new Set();this.swings=new Set();this.guards=new Set();this.looks=new Map();this.touchMove={x:0,y:0};this.jid=null;this.edges=[];this.actions=[];this.simHeld=false;this.actualHeld=false;}
 syncSwing(){let held=this.swings.size>0||this.keys.has('KeyF');if(held!==this.actualHeld){this.actualHeld=held;this.edges.push(held);}}
 keyDown(code){if(this.keys.has(code))return;this.keys.add(code);this.syncSwing();if(code==='KeyZ'||code==='KeyJ')this.action('attack');if(code==='KeyX'||code==='KeyK')this.action('counter');}
 keyUp(code){this.keys.delete(code);this.syncSwing();}
 swingDown(id){this.swings.add(id);this.syncSwing();}
 swingUp(id){this.swings.delete(id);this.syncSwing();}
 guardDown(id){if(!this.guards.has(id)){this.guards.add(id);this.action('counter');}}
 guardUp(id){this.guards.delete(id);}
 action(name){if(this.actions.length<12)this.actions.push(name);}
 next(){if(this.edges.length)this.simHeld=this.edges.shift();let action=this.actions.shift();return {swing:this.simHeld,attack:action==='attack',counter:action==='counter',guard:this.guards.size>0||this.keys.has('KeyX')||this.keys.has('KeyK')};}
 clear(){this.keys.clear();this.swings.clear();this.guards.clear();this.looks.clear();this.jid=null;this.touchMove.x=this.touchMove.y=0;this.edges.length=0;this.actions.length=0;this.simHeld=this.actualHeld=false;}
}
