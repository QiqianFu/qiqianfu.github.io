var G5=((J)=>typeof require<"u"?require:typeof Proxy<"u"?new Proxy(J,{get:(Q,$)=>(typeof require<"u"?require:Q)[$]}):J)(function(J){if(typeof require<"u")return require.apply(this,arguments);throw Error('Dynamic require of "'+J+'" is not supported')});var dZ="187";var uZ=0,HQ=1,cZ=2;var o8=1,nZ=2,C8=3,P8=0,pJ=1,uJ=2,J8=0,a8=1,YQ=2,XQ=3,UQ=4,sZ=5;var w8=100,iZ=101,oZ=102,aZ=103,rZ=104,tZ=200,eZ=201,JK=202,QK=203,$K=204,ZK=205,KK=206,WK=207,HK=208,YK=209,XK=210,UK=211,GK=212,NK=213,EK=214,qK=0,FK=1,DK=2,GQ=3,OK=4,RK=5,MK=6,kK=7,LK=0,VK=1,BK=2,U9=0,NQ=1,EQ=2,qQ=3,FQ=4,DQ=5,OQ=6,RQ=7;var r8=301,T8=302,u7=303,c7=304,n7=1000,s7=1001,zK=1002,j9=1003,IK=1004;var t8=1005;var iJ=1006,i7=1007;var y9=1008;var $9=1009,AK=1010,_K=1011,e8=1012,MQ=1013,v9=1014,B9=1015,G9=1016,kQ=1017,LQ=1018,Q8=1020,CK=35902,PK=35899,wK=1021,TK=1022,z9=1023,S8=1026,f9=1027,SK=1028,VQ=1029,$8=1030,BQ=1031;var zQ=1033,o7=33776,a7=33777,r7=33778,t7=33779,IQ=35840,AQ=35841,_Q=35842,CQ=35843,PQ=36196,wQ=37492,TQ=37496,SQ=37488,jQ=37489,e7=37490,yQ=37491,vQ=37808,fQ=37809,hQ=37810,bQ=37811,xQ=37812,gQ=37813,pQ=37814,mQ=37815,lQ=37816,dQ=37817,uQ=37818,cQ=37819,nQ=37820,sQ=37821,iQ=36492,oQ=36494,aQ=36495,rQ=36283,tQ=36284,J6=36285,eQ=36286;var J$=3201;var Q$=0,jK=1,Z8="",Q6="srgb",$$="srgb-linear",Z$="linear",NJ="srgb";var yK=512,vK=513,fK=514,K$=515,hK=516,bK=517,W$=518,H$=519;var Y$="300 es",X$=2000;function ZH(J){for(let Q=J.length-1;Q>=0;--Q)if(J[Q]>=65535)return!0;return!1}function KH(J){return ArrayBuffer.isView(J)&&!(J instanceof DataView)}function c8(J){return document.createElementNS("http://www.w3.org/1999/xhtml",J)}function xK(){let J=c8("canvas");return J.style.display="block",J}var UZ={},A8=null;function U$(...J){let Q="THREE."+J.shift();if(A8)A8("log",Q,...J);else console.log(Q,...J)}function gK(J){let Q=J[0];if(typeof Q==="string"&&Q.startsWith("TSL:")){let $=J[1];if($&&$.isStackTrace)J[0]+=" "+$.getLocation();else J[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return J}function T0(...J){J=gK(J);let Q="THREE."+J.shift();if(A8)A8("warn",Q,...J);else{let $=J[0];if($&&$.isStackTrace)console.warn($.getError(Q));else console.warn(Q,...J)}}function g0(...J){J=gK(J);let Q="THREE."+J.shift();if(A8)A8("error",Q,...J);else{let $=J[0];if($&&$.isStackTrace)console.error($.getError(Q));else console.error(Q,...J)}}function l8(...J){let Q=J.join(" ");if(Q in UZ)return;UZ[Q]=!0,T0(...J)}function pK(J,Q,$){return new Promise(function(Z,K){function W(){switch(J.clientWaitSync(Q,J.SYNC_FLUSH_COMMANDS_BIT,0)){case J.WAIT_FAILED:K();break;case J.TIMEOUT_EXPIRED:setTimeout(W,$);break;default:Z()}}setTimeout(W,$)})}var mK={[0]:0,[2]:6,[4]:4,[3]:5,[1]:1,[6]:2,[7]:7,[5]:3};class I9{addEventListener(J,Q){if(this._listeners===void 0)this._listeners={};let $=this._listeners;if($[J]===void 0)$[J]=[];if($[J].indexOf(Q)===-1)$[J].push(Q)}hasEventListener(J,Q){let $=this._listeners;if($===void 0)return!1;return $[J]!==void 0&&$[J].indexOf(Q)!==-1}removeEventListener(J,Q){let $=this._listeners;if($===void 0)return;let Z=$[J];if(Z!==void 0){let K=Z.indexOf(Q);if(K!==-1)Z.splice(K,1)}}dispatchEvent(J){let Q=this._listeners;if(Q===void 0)return;let $=Q[J.type];if($!==void 0){J.target=this;let Z=$.slice(0);for(let K=0,W=Z.length;K<W;K++)Z[K].call(this,J);J.target=null}}}var SJ=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var T6=Math.PI/180,m7=180/Math.PI;function j8(){let J=Math.random()*4294967295|0,Q=Math.random()*4294967295|0,$=Math.random()*4294967295|0,Z=Math.random()*4294967295|0;return(SJ[J&255]+SJ[J>>8&255]+SJ[J>>16&255]+SJ[J>>24&255]+"-"+SJ[Q&255]+SJ[Q>>8&255]+"-"+SJ[Q>>16&15|64]+SJ[Q>>24&255]+"-"+SJ[$&63|128]+SJ[$>>8&255]+"-"+SJ[$>>16&255]+SJ[$>>24&255]+SJ[Z&255]+SJ[Z>>8&255]+SJ[Z>>16&255]+SJ[Z>>24&255]).toLowerCase()}function n0(J,Q,$){return Math.max(Q,Math.min($,J))}function WH(J,Q){return(J%Q+Q)%Q}function S6(J,Q,$){return(1-$)*J+$*Q}function lK(J){return Math.pow(2,Math.floor(Math.log(J)/Math.LN2))}function G$(J){switch(J.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function HH(J,Q){if(Q.constructor===Float32Array)return J;let $=G$(Q);if($===void 0)throw Error("THREE.MathUtils: Invalid component type.");return Math.max(J/$,-1)}function YH(J,Q){if(Q.constructor===Float32Array)return J;let $=G$(Q);if($===void 0)throw Error("THREE.MathUtils: Invalid component type.");return Math.round(J*$)}class Y0{static{this.prototype.isVector2=!0}constructor(J=0,Q=0){this.x=J,this.y=Q}get width(){return this.x}set width(J){this.x=J}get height(){return this.y}set height(J){this.y=J}set(J,Q){return this.x=J,this.y=Q,this}setScalar(J){return this.x=J,this.y=J,this}setX(J){return this.x=J,this}setY(J){return this.y=J,this}setComponent(J,Q){switch(J){case 0:this.x=Q;break;case 1:this.y=Q;break;default:throw Error("THREE.Vector2: index is out of range: "+J)}return this}getComponent(J){switch(J){case 0:return this.x;case 1:return this.y;default:throw Error("THREE.Vector2: index is out of range: "+J)}}clone(){return new this.constructor(this.x,this.y)}copy(J){return this.x=J.x,this.y=J.y,this}add(J){return this.x+=J.x,this.y+=J.y,this}addScalar(J){return this.x+=J,this.y+=J,this}addVectors(J,Q){return this.x=J.x+Q.x,this.y=J.y+Q.y,this}addScaledVector(J,Q){return this.x+=J.x*Q,this.y+=J.y*Q,this}sub(J){return this.x-=J.x,this.y-=J.y,this}subScalar(J){return this.x-=J,this.y-=J,this}subVectors(J,Q){return this.x=J.x-Q.x,this.y=J.y-Q.y,this}multiply(J){return this.x*=J.x,this.y*=J.y,this}multiplyScalar(J){return this.x*=J,this.y*=J,this}divide(J){return this.x/=J.x,this.y/=J.y,this}divideScalar(J){return this.multiplyScalar(1/J)}applyMatrix3(J){let Q=this.x,$=this.y,Z=J.elements;return this.x=Z[0]*Q+Z[3]*$+Z[6],this.y=Z[1]*Q+Z[4]*$+Z[7],this}min(J){return this.x=Math.min(this.x,J.x),this.y=Math.min(this.y,J.y),this}max(J){return this.x=Math.max(this.x,J.x),this.y=Math.max(this.y,J.y),this}clamp(J,Q){return this.x=n0(this.x,J.x,Q.x),this.y=n0(this.y,J.y,Q.y),this}clampScalar(J,Q){return this.x=n0(this.x,J,Q),this.y=n0(this.y,J,Q),this}clampLength(J,Q){let $=this.length();return this.divideScalar($||1).multiplyScalar(n0($,J,Q))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(J){return this.x*J.x+this.y*J.y}cross(J){return this.x*J.y-this.y*J.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(J){let Q=Math.sqrt(this.lengthSq()*J.lengthSq());if(Q===0)return Math.PI/2;let $=this.dot(J)/Q;return Math.acos(n0($,-1,1))}distanceTo(J){return Math.sqrt(this.distanceToSquared(J))}distanceToSquared(J){let Q=this.x-J.x,$=this.y-J.y;return Q*Q+$*$}manhattanDistanceTo(J){return Math.abs(this.x-J.x)+Math.abs(this.y-J.y)}setLength(J){return this.normalize().multiplyScalar(J)}lerp(J,Q){return this.x+=(J.x-this.x)*Q,this.y+=(J.y-this.y)*Q,this}lerpVectors(J,Q,$){return this.x=J.x+(Q.x-J.x)*$,this.y=J.y+(Q.y-J.y)*$,this}equals(J){return J.x===this.x&&J.y===this.y}fromArray(J,Q=0){return this.x=J[Q],this.y=J[Q+1],this}toArray(J=[],Q=0){return J[Q]=this.x,J[Q+1]=this.y,J}fromBufferAttribute(J,Q){return this.x=J.getX(Q),this.y=J.getY(Q),this}rotateAround(J,Q){let $=Math.cos(Q),Z=Math.sin(Q),K=this.x-J.x,W=this.y-J.y;return this.x=K*$-W*Z+J.x,this.y=K*Z+W*$+J.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class yJ{constructor(J=0,Q=0,$=0,Z=1){this.isQuaternion=!0,this._x=J,this._y=Q,this._z=$,this._w=Z}static slerpFlat(J,Q,$,Z,K,W,H){let Y=$[Z+0],X=$[Z+1],U=$[Z+2],N=$[Z+3],E=K[W+0],G=K[W+1],D=K[W+2],R=K[W+3];if(N!==R||Y!==E||X!==G||U!==D){let k=Y*E+X*G+U*D+N*R;if(k<0)E=-E,G=-G,D=-D,R=-R,k=-k;let F=1-H;if(k<0.9995){let q=Math.acos(k),z=Math.sin(q);F=Math.sin(F*q)/z,H=Math.sin(H*q)/z,Y=Y*F+E*H,X=X*F+G*H,U=U*F+D*H,N=N*F+R*H}else{Y=Y*F+E*H,X=X*F+G*H,U=U*F+D*H,N=N*F+R*H;let q=1/Math.sqrt(Y*Y+X*X+U*U+N*N);Y*=q,X*=q,U*=q,N*=q}}J[Q]=Y,J[Q+1]=X,J[Q+2]=U,J[Q+3]=N}static multiplyQuaternionsFlat(J,Q,$,Z,K,W){let H=$[Z],Y=$[Z+1],X=$[Z+2],U=$[Z+3],N=K[W],E=K[W+1],G=K[W+2],D=K[W+3];return J[Q]=H*D+U*N+Y*G-X*E,J[Q+1]=Y*D+U*E+X*N-H*G,J[Q+2]=X*D+U*G+H*E-Y*N,J[Q+3]=U*D-H*N-Y*E-X*G,J}get x(){return this._x}set x(J){this._x=J,this._onChangeCallback()}get y(){return this._y}set y(J){this._y=J,this._onChangeCallback()}get z(){return this._z}set z(J){this._z=J,this._onChangeCallback()}get w(){return this._w}set w(J){this._w=J,this._onChangeCallback()}set(J,Q,$,Z){return this._x=J,this._y=Q,this._z=$,this._w=Z,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(J){return this._x=J.x,this._y=J.y,this._z=J.z,this._w=J.w,this._onChangeCallback(),this}setFromEuler(J,Q=!0){let{_x:$,_y:Z,_z:K,_order:W}=J,H=Math.cos,Y=Math.sin,X=H($/2),U=H(Z/2),N=H(K/2),E=Y($/2),G=Y(Z/2),D=Y(K/2);switch(W){case"XYZ":this._x=E*U*N+X*G*D,this._y=X*G*N-E*U*D,this._z=X*U*D+E*G*N,this._w=X*U*N-E*G*D;break;case"YXZ":this._x=E*U*N+X*G*D,this._y=X*G*N-E*U*D,this._z=X*U*D-E*G*N,this._w=X*U*N+E*G*D;break;case"ZXY":this._x=E*U*N-X*G*D,this._y=X*G*N+E*U*D,this._z=X*U*D+E*G*N,this._w=X*U*N-E*G*D;break;case"ZYX":this._x=E*U*N-X*G*D,this._y=X*G*N+E*U*D,this._z=X*U*D-E*G*N,this._w=X*U*N+E*G*D;break;case"YZX":this._x=E*U*N+X*G*D,this._y=X*G*N+E*U*D,this._z=X*U*D-E*G*N,this._w=X*U*N-E*G*D;break;case"XZY":this._x=E*U*N-X*G*D,this._y=X*G*N-E*U*D,this._z=X*U*D+E*G*N,this._w=X*U*N+E*G*D;break;default:T0("Quaternion: .setFromEuler() encountered an unknown order: "+W)}if(Q===!0)this._onChangeCallback();return this}setFromAxisAngle(J,Q){let $=Q/2,Z=Math.sin($);return this._x=J.x*Z,this._y=J.y*Z,this._z=J.z*Z,this._w=Math.cos($),this._onChangeCallback(),this}setFromRotationMatrix(J){let Q=J.elements,$=Q[0],Z=Q[4],K=Q[8],W=Q[1],H=Q[5],Y=Q[9],X=Q[2],U=Q[6],N=Q[10],E=$+H+N;if(E>0){let G=0.5/Math.sqrt(E+1);this._w=0.25/G,this._x=(U-Y)*G,this._y=(K-X)*G,this._z=(W-Z)*G}else if($>H&&$>N){let G=2*Math.sqrt(1+$-H-N);this._w=(U-Y)/G,this._x=0.25*G,this._y=(Z+W)/G,this._z=(K+X)/G}else if(H>N){let G=2*Math.sqrt(1+H-$-N);this._w=(K-X)/G,this._x=(Z+W)/G,this._y=0.25*G,this._z=(Y+U)/G}else{let G=2*Math.sqrt(1+N-$-H);this._w=(W-Z)/G,this._x=(K+X)/G,this._y=(Y+U)/G,this._z=0.25*G}return this._onChangeCallback(),this}setFromUnitVectors(J,Q){let $=J.dot(Q)+1;if($<0.00000001)if($=0,Math.abs(J.x)>Math.abs(J.z))this._x=-J.y,this._y=J.x,this._z=0,this._w=$;else this._x=0,this._y=-J.z,this._z=J.y,this._w=$;else this._x=J.y*Q.z-J.z*Q.y,this._y=J.z*Q.x-J.x*Q.z,this._z=J.x*Q.y-J.y*Q.x,this._w=$;return this.normalize()}angleTo(J){return 2*Math.acos(Math.abs(n0(this.dot(J),-1,1)))}rotateTowards(J,Q){let $=this.angleTo(J);if($===0)return this;let Z=Math.min(1,Q/$);return this.slerp(J,Z),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(J){return this._x*J._x+this._y*J._y+this._z*J._z+this._w*J._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let J=this.length();if(J===0)this._x=0,this._y=0,this._z=0,this._w=1;else J=1/J,this._x=this._x*J,this._y=this._y*J,this._z=this._z*J,this._w=this._w*J;return this._onChangeCallback(),this}multiply(J){return this.multiplyQuaternions(this,J)}premultiply(J){return this.multiplyQuaternions(J,this)}multiplyQuaternions(J,Q){let{_x:$,_y:Z,_z:K,_w:W}=J,H=Q._x,Y=Q._y,X=Q._z,U=Q._w;return this._x=$*U+W*H+Z*X-K*Y,this._y=Z*U+W*Y+K*H-$*X,this._z=K*U+W*X+$*Y-Z*H,this._w=W*U-$*H-Z*Y-K*X,this._onChangeCallback(),this}slerp(J,Q){let{_x:$,_y:Z,_z:K,_w:W}=J,H=this.dot(J);if(H<0)$=-$,Z=-Z,K=-K,W=-W,H=-H;let Y=1-Q;if(H<0.9995){let X=Math.acos(H),U=Math.sin(X);Y=Math.sin(Y*X)/U,Q=Math.sin(Q*X)/U,this._x=this._x*Y+$*Q,this._y=this._y*Y+Z*Q,this._z=this._z*Y+K*Q,this._w=this._w*Y+W*Q,this._onChangeCallback()}else this._x=this._x*Y+$*Q,this._y=this._y*Y+Z*Q,this._z=this._z*Y+K*Q,this._w=this._w*Y+W*Q,this.normalize();return this}slerpQuaternions(J,Q,$){return this.copy(J).slerp(Q,$)}random(){let J=2*Math.PI*Math.random(),Q=2*Math.PI*Math.random(),$=Math.random(),Z=Math.sqrt(1-$),K=Math.sqrt($);return this.set(Z*Math.sin(J),Z*Math.cos(J),K*Math.sin(Q),K*Math.cos(Q))}equals(J){return J._x===this._x&&J._y===this._y&&J._z===this._z&&J._w===this._w}fromArray(J,Q=0){return this._x=J[Q],this._y=J[Q+1],this._z=J[Q+2],this._w=J[Q+3],this._onChangeCallback(),this}toArray(J=[],Q=0){return J[Q]=this._x,J[Q+1]=this._y,J[Q+2]=this._z,J[Q+3]=this._w,J}fromBufferAttribute(J,Q){return this._x=J.getX(Q),this._y=J.getY(Q),this._z=J.getZ(Q),this._w=J.getW(Q),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(J){return this._onChangeCallback=J,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class j{static{this.prototype.isVector3=!0}constructor(J=0,Q=0,$=0){this.x=J,this.y=Q,this.z=$}set(J,Q,$){if($===void 0)$=this.z;return this.x=J,this.y=Q,this.z=$,this}setScalar(J){return this.x=J,this.y=J,this.z=J,this}setX(J){return this.x=J,this}setY(J){return this.y=J,this}setZ(J){return this.z=J,this}setComponent(J,Q){switch(J){case 0:this.x=Q;break;case 1:this.y=Q;break;case 2:this.z=Q;break;default:throw Error("THREE.Vector3: index is out of range: "+J)}return this}getComponent(J){switch(J){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error("THREE.Vector3: index is out of range: "+J)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(J){return this.x=J.x,this.y=J.y,this.z=J.z,this}add(J){return this.x+=J.x,this.y+=J.y,this.z+=J.z,this}addScalar(J){return this.x+=J,this.y+=J,this.z+=J,this}addVectors(J,Q){return this.x=J.x+Q.x,this.y=J.y+Q.y,this.z=J.z+Q.z,this}addScaledVector(J,Q){return this.x+=J.x*Q,this.y+=J.y*Q,this.z+=J.z*Q,this}sub(J){return this.x-=J.x,this.y-=J.y,this.z-=J.z,this}subScalar(J){return this.x-=J,this.y-=J,this.z-=J,this}subVectors(J,Q){return this.x=J.x-Q.x,this.y=J.y-Q.y,this.z=J.z-Q.z,this}multiply(J){return this.x*=J.x,this.y*=J.y,this.z*=J.z,this}multiplyScalar(J){return this.x*=J,this.y*=J,this.z*=J,this}multiplyVectors(J,Q){return this.x=J.x*Q.x,this.y=J.y*Q.y,this.z=J.z*Q.z,this}applyEuler(J){return this.applyQuaternion(GZ.setFromEuler(J))}applyAxisAngle(J,Q){return this.applyQuaternion(GZ.setFromAxisAngle(J,Q))}applyMatrix3(J){let Q=this.x,$=this.y,Z=this.z,K=J.elements;return this.x=K[0]*Q+K[3]*$+K[6]*Z,this.y=K[1]*Q+K[4]*$+K[7]*Z,this.z=K[2]*Q+K[5]*$+K[8]*Z,this}applyNormalMatrix(J){return this.applyMatrix3(J).normalize()}applyMatrix4(J){let Q=this.x,$=this.y,Z=this.z,K=J.elements,W=1/(K[3]*Q+K[7]*$+K[11]*Z+K[15]);return this.x=(K[0]*Q+K[4]*$+K[8]*Z+K[12])*W,this.y=(K[1]*Q+K[5]*$+K[9]*Z+K[13])*W,this.z=(K[2]*Q+K[6]*$+K[10]*Z+K[14])*W,this}applyQuaternion(J){let Q=this.x,$=this.y,Z=this.z,K=J.x,W=J.y,H=J.z,Y=J.w,X=2*(W*Z-H*$),U=2*(H*Q-K*Z),N=2*(K*$-W*Q);return this.x=Q+Y*X+W*N-H*U,this.y=$+Y*U+H*X-K*N,this.z=Z+Y*N+K*U-W*X,this}project(J){return this.applyMatrix4(J.matrixWorldInverse).applyMatrix4(J.projectionMatrix)}unproject(J){return this.applyMatrix4(J.projectionMatrixInverse).applyMatrix4(J.matrixWorld)}transformDirection(J){let Q=this.x,$=this.y,Z=this.z,K=J.elements;return this.x=K[0]*Q+K[4]*$+K[8]*Z,this.y=K[1]*Q+K[5]*$+K[9]*Z,this.z=K[2]*Q+K[6]*$+K[10]*Z,this.normalize()}divide(J){return this.x/=J.x,this.y/=J.y,this.z/=J.z,this}divideScalar(J){return this.multiplyScalar(1/J)}min(J){return this.x=Math.min(this.x,J.x),this.y=Math.min(this.y,J.y),this.z=Math.min(this.z,J.z),this}max(J){return this.x=Math.max(this.x,J.x),this.y=Math.max(this.y,J.y),this.z=Math.max(this.z,J.z),this}clamp(J,Q){return this.x=n0(this.x,J.x,Q.x),this.y=n0(this.y,J.y,Q.y),this.z=n0(this.z,J.z,Q.z),this}clampScalar(J,Q){return this.x=n0(this.x,J,Q),this.y=n0(this.y,J,Q),this.z=n0(this.z,J,Q),this}clampLength(J,Q){let $=this.length();return this.divideScalar($||1).multiplyScalar(n0($,J,Q))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(J){return this.x*J.x+this.y*J.y+this.z*J.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(J){return this.normalize().multiplyScalar(J)}lerp(J,Q){return this.x+=(J.x-this.x)*Q,this.y+=(J.y-this.y)*Q,this.z+=(J.z-this.z)*Q,this}lerpVectors(J,Q,$){return this.x=J.x+(Q.x-J.x)*$,this.y=J.y+(Q.y-J.y)*$,this.z=J.z+(Q.z-J.z)*$,this}cross(J){return this.crossVectors(this,J)}crossVectors(J,Q){let{x:$,y:Z,z:K}=J,W=Q.x,H=Q.y,Y=Q.z;return this.x=Z*Y-K*H,this.y=K*W-$*Y,this.z=$*H-Z*W,this}projectOnVector(J){let Q=J.lengthSq();if(Q===0)return this.set(0,0,0);let $=J.dot(this)/Q;return this.copy(J).multiplyScalar($)}projectOnPlane(J){return j6.copy(this).projectOnVector(J),this.sub(j6)}reflect(J){return this.sub(j6.copy(J).multiplyScalar(2*this.dot(J)))}angleTo(J){let Q=Math.sqrt(this.lengthSq()*J.lengthSq());if(Q===0)return Math.PI/2;let $=this.dot(J)/Q;return Math.acos(n0($,-1,1))}distanceTo(J){return Math.sqrt(this.distanceToSquared(J))}distanceToSquared(J){let Q=this.x-J.x,$=this.y-J.y,Z=this.z-J.z;return Q*Q+$*$+Z*Z}manhattanDistanceTo(J){return Math.abs(this.x-J.x)+Math.abs(this.y-J.y)+Math.abs(this.z-J.z)}setFromSpherical(J){return this.setFromSphericalCoords(J.radius,J.phi,J.theta)}setFromSphericalCoords(J,Q,$){let Z=Math.sin(Q)*J;return this.x=Z*Math.sin($),this.y=Math.cos(Q)*J,this.z=Z*Math.cos($),this}setFromCylindrical(J){return this.setFromCylindricalCoords(J.radius,J.theta,J.y)}setFromCylindricalCoords(J,Q,$){return this.x=J*Math.sin(Q),this.y=$,this.z=J*Math.cos(Q),this}setFromMatrixPosition(J){let Q=J.elements;return this.x=Q[12],this.y=Q[13],this.z=Q[14],this}setFromMatrixScale(J){let Q=this.setFromMatrixColumn(J,0).length(),$=this.setFromMatrixColumn(J,1).length(),Z=this.setFromMatrixColumn(J,2).length();return this.x=Q,this.y=$,this.z=Z,this}setFromMatrixColumn(J,Q){return this.fromArray(J.elements,Q*4)}setFromMatrix3Column(J,Q){return this.fromArray(J.elements,Q*3)}setFromEuler(J){return this.x=J._x,this.y=J._y,this.z=J._z,this}setFromColor(J){return this.x=J.r,this.y=J.g,this.z=J.b,this}equals(J){return J.x===this.x&&J.y===this.y&&J.z===this.z}fromArray(J,Q=0){return this.x=J[Q],this.y=J[Q+1],this.z=J[Q+2],this}toArray(J=[],Q=0){return J[Q]=this.x,J[Q+1]=this.y,J[Q+2]=this.z,J}fromBufferAttribute(J,Q){return this.x=J.getX(Q),this.y=J.getY(Q),this.z=J.getZ(Q),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let J=Math.random()*Math.PI*2,Q=Math.random()*2-1,$=Math.sqrt(1-Q*Q);return this.x=$*Math.cos(J),this.y=Q,this.z=$*Math.sin(J),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}var j6=new j,GZ=new yJ;class m0{static{this.prototype.isMatrix3=!0}constructor(J,Q,$,Z,K,W,H,Y,X){if(this.elements=[1,0,0,0,1,0,0,0,1],J!==void 0)this.set(J,Q,$,Z,K,W,H,Y,X)}set(J,Q,$,Z,K,W,H,Y,X){let U=this.elements;return U[0]=J,U[1]=Z,U[2]=H,U[3]=Q,U[4]=K,U[5]=Y,U[6]=$,U[7]=W,U[8]=X,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(J){let Q=this.elements,$=J.elements;return Q[0]=$[0],Q[1]=$[1],Q[2]=$[2],Q[3]=$[3],Q[4]=$[4],Q[5]=$[5],Q[6]=$[6],Q[7]=$[7],Q[8]=$[8],this}extractBasis(J,Q,$){return J.setFromMatrix3Column(this,0),Q.setFromMatrix3Column(this,1),$.setFromMatrix3Column(this,2),this}setFromMatrix4(J){let Q=J.elements;return this.set(Q[0],Q[4],Q[8],Q[1],Q[5],Q[9],Q[2],Q[6],Q[10]),this}multiply(J){return this.multiplyMatrices(this,J)}premultiply(J){return this.multiplyMatrices(J,this)}multiplyMatrices(J,Q){let $=J.elements,Z=Q.elements,K=this.elements,W=$[0],H=$[3],Y=$[6],X=$[1],U=$[4],N=$[7],E=$[2],G=$[5],D=$[8],R=Z[0],k=Z[3],F=Z[6],q=Z[1],z=Z[4],B=Z[7],V=Z[2],_=Z[5],C=Z[8];return K[0]=W*R+H*q+Y*V,K[3]=W*k+H*z+Y*_,K[6]=W*F+H*B+Y*C,K[1]=X*R+U*q+N*V,K[4]=X*k+U*z+N*_,K[7]=X*F+U*B+N*C,K[2]=E*R+G*q+D*V,K[5]=E*k+G*z+D*_,K[8]=E*F+G*B+D*C,this}multiplyScalar(J){let Q=this.elements;return Q[0]*=J,Q[3]*=J,Q[6]*=J,Q[1]*=J,Q[4]*=J,Q[7]*=J,Q[2]*=J,Q[5]*=J,Q[8]*=J,this}determinant(){let J=this.elements,Q=J[0],$=J[1],Z=J[2],K=J[3],W=J[4],H=J[5],Y=J[6],X=J[7],U=J[8];return Q*W*U-Q*H*X-$*K*U+$*H*Y+Z*K*X-Z*W*Y}invert(){let J=this.elements,Q=J[0],$=J[1],Z=J[2],K=J[3],W=J[4],H=J[5],Y=J[6],X=J[7],U=J[8],N=U*W-H*X,E=H*Y-U*K,G=X*K-W*Y,D=Q*N+$*E+Z*G;if(D===0)return this.set(0,0,0,0,0,0,0,0,0);let R=1/D;return J[0]=N*R,J[1]=(Z*X-U*$)*R,J[2]=(H*$-Z*W)*R,J[3]=E*R,J[4]=(U*Q-Z*Y)*R,J[5]=(Z*K-H*Q)*R,J[6]=G*R,J[7]=($*Y-X*Q)*R,J[8]=(W*Q-$*K)*R,this}transpose(){let J,Q=this.elements;return J=Q[1],Q[1]=Q[3],Q[3]=J,J=Q[2],Q[2]=Q[6],Q[6]=J,J=Q[5],Q[5]=Q[7],Q[7]=J,this}getNormalMatrix(J){return this.setFromMatrix4(J).invert().transpose()}transposeIntoArray(J){let Q=this.elements;return J[0]=Q[0],J[1]=Q[3],J[2]=Q[6],J[3]=Q[1],J[4]=Q[4],J[5]=Q[7],J[6]=Q[2],J[7]=Q[5],J[8]=Q[8],this}setUvTransform(J,Q,$,Z,K,W,H){let Y=Math.cos(K),X=Math.sin(K);return this.set($*Y,$*X,-$*(Y*W+X*H)+W+J,-Z*X,Z*Y,-Z*(-X*W+Y*H)+H+Q,0,0,1),this}scale(J,Q){return l8("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(y6.makeScale(J,Q)),this}rotate(J){return l8("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(y6.makeRotation(-J)),this}translate(J,Q){return l8("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(y6.makeTranslation(J,Q)),this}makeTranslation(J,Q){if(J.isVector2)this.set(1,0,J.x,0,1,J.y,0,0,1);else this.set(1,0,J,0,1,Q,0,0,1);return this}makeRotation(J){let Q=Math.cos(J),$=Math.sin(J);return this.set(Q,-$,0,$,Q,0,0,0,1),this}makeScale(J,Q){return this.set(J,0,0,0,Q,0,0,0,1),this}equals(J){let Q=this.elements,$=J.elements;for(let Z=0;Z<9;Z++)if(Q[Z]!==$[Z])return!1;return!0}fromArray(J,Q=0){for(let $=0;$<9;$++)this.elements[$]=J[$+Q];return this}toArray(J=[],Q=0){let $=this.elements;return J[Q]=$[0],J[Q+1]=$[1],J[Q+2]=$[2],J[Q+3]=$[3],J[Q+4]=$[4],J[Q+5]=$[5],J[Q+6]=$[6],J[Q+7]=$[7],J[Q+8]=$[8],J}clone(){return new this.constructor().fromArray(this.elements)}}var y6=new m0,NZ=new m0().set(0.4123908,0.3575843,0.1804808,0.212639,0.7151687,0.0721923,0.0193308,0.1191948,0.9505322),EZ=new m0().set(3.2409699,-1.5373832,-0.4986108,-0.9692436,1.8759675,0.0415551,0.0556301,-0.203977,1.0569715);function XH(){let J={enabled:!0,workingColorSpace:"srgb-linear",spaces:{},convert:function(K,W,H){if(this.enabled===!1||W===H||!W||!H)return K;if(this.spaces[W].transfer==="srgb")K.r=V9(K.r),K.g=V9(K.g),K.b=V9(K.b);if(this.spaces[W].primaries!==this.spaces[H].primaries)K.applyMatrix3(this.spaces[W].toXYZ),K.applyMatrix3(this.spaces[H].fromXYZ);if(this.spaces[H].transfer==="srgb")K.r=I8(K.r),K.g=I8(K.g),K.b=I8(K.b);return K},workingToColorSpace:function(K,W){return this.convert(K,this.workingColorSpace,W)},colorSpaceToWorking:function(K,W){return this.convert(K,W,this.workingColorSpace)},getPrimaries:function(K){return this.spaces[K].primaries},getTransfer:function(K){if(K==="")return"linear";return this.spaces[K].transfer},getToneMappingMode:function(K){return this.spaces[K].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(K,W=this.workingColorSpace){return K.fromArray(this.spaces[W].luminanceCoefficients)},define:function(K){Object.assign(this.spaces,K)},_getMatrix:function(K,W,H){return K.copy(this.spaces[H].fromXYZ).multiply(this.spaces[W].toXYZ)},_getDrawingBufferColorSpace:function(K){return this.spaces[K].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(K=this.workingColorSpace){return this.spaces[K].workingColorSpaceConfig.unpackColorSpace}},Q=[0.64,0.33,0.3,0.6,0.15,0.06],$=[0.2126,0.7152,0.0722],Z=[0.3127,0.329];return J.define({["srgb-linear"]:{primaries:Q,whitePoint:Z,transfer:"linear",toXYZ:NZ,fromXYZ:EZ,luminanceCoefficients:$,workingColorSpaceConfig:{unpackColorSpace:"srgb"},outputColorSpaceConfig:{drawingBufferColorSpace:"srgb"}},["srgb"]:{primaries:Q,whitePoint:Z,transfer:"srgb",toXYZ:NZ,fromXYZ:EZ,luminanceCoefficients:$,outputColorSpaceConfig:{drawingBufferColorSpace:"srgb"}}}),J}var e0=XH();function V9(J){return J<0.04045?J*0.0773993808:Math.pow(J*0.9478672986+0.0521327014,2.4)}function I8(J){return J<0.0031308?J*12.92:1.055*Math.pow(J,0.41666)-0.055}var G8;class N${static getDataURL(J,Q="image/png"){if(/^data:/i.test(J.src))return J.src;if(typeof HTMLCanvasElement>"u")return J.src;let $;if(J instanceof HTMLCanvasElement)$=J;else{if(G8===void 0)G8=c8("canvas");G8.width=J.width,G8.height=J.height;let Z=G8.getContext("2d");if(J instanceof ImageData)Z.putImageData(J,0,0);else Z.drawImage(J,0,0,J.width,J.height);$=G8}return $.toDataURL(Q)}static sRGBToLinear(J){if(typeof HTMLImageElement<"u"&&J instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&J instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&J instanceof ImageBitmap){let Q=c8("canvas");Q.width=J.width,Q.height=J.height;let $=Q.getContext("2d");$.drawImage(J,0,0,J.width,J.height);let Z=$.getImageData(0,0,J.width,J.height),K=Z.data;for(let W=0;W<K.length;W++)K[W]=V9(K[W]/255)*255;return $.putImageData(Z,0,0),Q}else if(J.data){let Q=J.data.slice(0);for(let $=0;$<Q.length;$++)if(Q instanceof Uint8Array||Q instanceof Uint8ClampedArray)Q[$]=Math.floor(V9(Q[$]/255)*255);else Q[$]=V9(Q[$]);return{data:Q,width:J.width,height:J.height}}else return T0("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),J}}var UH=0;class J7{constructor(J=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:UH++}),this.uuid=j8(),this.data=J,this.dataReady=!0,this.version=0}getSize(J){let Q=this.data;if(typeof HTMLVideoElement<"u"&&Q instanceof HTMLVideoElement)J.set(Q.videoWidth,Q.videoHeight,0);else if(typeof VideoFrame<"u"&&Q instanceof VideoFrame)J.set(Q.displayWidth,Q.displayHeight,0);else if(Q!==null)J.set(Q.width||0,Q.height||0,Q.depth||0);else J.set(0,0,0);return J}set needsUpdate(J){if(J===!0)this.version++}toJSON(J){let Q=J===void 0||typeof J==="string";if(!Q&&J.images[this.uuid]!==void 0)return J.images[this.uuid];let $={uuid:this.uuid,url:""},Z=this.data;if(Z!==null){let K;if(Array.isArray(Z)){K=[];for(let W=0,H=Z.length;W<H;W++)if(Z[W].isDataTexture)K.push(v6(Z[W].image));else K.push(v6(Z[W]))}else K=v6(Z);$.url=K}if(!Q)J.images[this.uuid]=$;return $}}function v6(J){if(typeof HTMLImageElement<"u"&&J instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&J instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&J instanceof ImageBitmap)return N$.getDataURL(J);else if(J.data)return{data:Array.from(J.data),width:J.width,height:J.height,type:J.data.constructor.name};else return T0("Texture: Unable to serialize Texture."),{}}var GH=0,f6=new j;class PJ extends I9{constructor(J=PJ.DEFAULT_IMAGE,Q=PJ.DEFAULT_MAPPING,$=1001,Z=1001,K=1006,W=1008,H=1023,Y=1009,X=PJ.DEFAULT_ANISOTROPY,U=""){super();this.isTexture=!0,Object.defineProperty(this,"id",{value:GH++}),this.uuid=j8(),this.name="",this.source=new J7(J),this.mipmaps=[],this.mapping=Q,this.channel=0,this.wrapS=$,this.wrapT=Z,this.magFilter=K,this.minFilter=W,this.anisotropy=X,this.format=H,this.internalFormat=null,this.type=Y,this.offset=new Y0(0,0),this.repeat=new Y0(1,1),this.center=new Y0(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new m0,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=U,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=J&&J.depth&&J.depth>1?!0:!1,this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(f6).x}get height(){return this.source.getSize(f6).y}get depth(){return this.source.getSize(f6).z}get image(){return this.source.data}set image(J){this.source.data=J}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(J,Q){this.updateRanges.push({start:J,count:Q})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(J){return this.name=J.name,this.source=J.source,this.mipmaps=J.mipmaps.slice(0),this.mapping=J.mapping,this.channel=J.channel,this.wrapS=J.wrapS,this.wrapT=J.wrapT,this.magFilter=J.magFilter,this.minFilter=J.minFilter,this.anisotropy=J.anisotropy,this.format=J.format,this.internalFormat=J.internalFormat,this.type=J.type,this.normalized=J.normalized,this.offset.copy(J.offset),this.repeat.copy(J.repeat),this.center.copy(J.center),this.rotation=J.rotation,this.matrixAutoUpdate=J.matrixAutoUpdate,this.matrix.copy(J.matrix),this.generateMipmaps=J.generateMipmaps,this.mipmapsAutoUpdate=J.mipmapsAutoUpdate,this.premultiplyAlpha=J.premultiplyAlpha,this.flipY=J.flipY,this.unpackAlignment=J.unpackAlignment,this.colorSpace=J.colorSpace,this.renderTarget=J.renderTarget,this.isRenderTargetTexture=J.isRenderTargetTexture,this.isPMREMTexture=J.isPMREMTexture,this.isArrayTexture=J.isArrayTexture,this.userData=JSON.parse(JSON.stringify(J.userData)),this.needsUpdate=!0,this}setValues(J){for(let Q in J){let $=J[Q];if($===void 0){T0(`Texture.setValues(): parameter '${Q}' has value of undefined.`);continue}let Z=this[Q];if(Z===void 0){T0(`Texture.setValues(): property '${Q}' does not exist.`);continue}if(Z&&$&&(Z.isVector2&&$.isVector2))Z.copy($);else if(Z&&$&&(Z.isVector3&&$.isVector3))Z.copy($);else if(Z&&$&&(Z.isMatrix3&&$.isMatrix3))Z.copy($);else this[Q]=$}}toJSON(J){let Q=J===void 0||typeof J==="string";if(!Q&&J.textures[this.uuid]!==void 0)return J.textures[this.uuid];let $={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(J).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};if(Object.keys(this.userData).length>0)$.userData=this.userData;if(!Q)J.textures[this.uuid]=$;return $}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(J){if(this.mapping!==300)return J;if(J.applyMatrix3(this.matrix),J.x<0||J.x>1)switch(this.wrapS){case 1000:J.x=J.x-Math.floor(J.x);break;case 1001:J.x=J.x<0?0:1;break;case 1002:if(Math.abs(Math.floor(J.x)%2)===1)J.x=Math.ceil(J.x)-J.x;else J.x=J.x-Math.floor(J.x);break}if(J.y<0||J.y>1)switch(this.wrapT){case 1000:J.y=J.y-Math.floor(J.y);break;case 1001:J.y=J.y<0?0:1;break;case 1002:if(Math.abs(Math.floor(J.y)%2)===1)J.y=Math.ceil(J.y)-J.y;else J.y=J.y-Math.floor(J.y);break}if(this.flipY)J.y=1-J.y;return J}set needsUpdate(J){if(J===!0)this.version++,this.source.needsUpdate=!0}set needsPMREMUpdate(J){if(J===!0)this.pmremVersion++}}PJ.DEFAULT_IMAGE=null;PJ.DEFAULT_MAPPING=300;PJ.DEFAULT_ANISOTROPY=1;class DJ{static{this.prototype.isVector4=!0}constructor(J=0,Q=0,$=0,Z=1){this.x=J,this.y=Q,this.z=$,this.w=Z}get width(){return this.z}set width(J){this.z=J}get height(){return this.w}set height(J){this.w=J}set(J,Q,$,Z){return this.x=J,this.y=Q,this.z=$,this.w=Z,this}setScalar(J){return this.x=J,this.y=J,this.z=J,this.w=J,this}setX(J){return this.x=J,this}setY(J){return this.y=J,this}setZ(J){return this.z=J,this}setW(J){return this.w=J,this}setComponent(J,Q){switch(J){case 0:this.x=Q;break;case 1:this.y=Q;break;case 2:this.z=Q;break;case 3:this.w=Q;break;default:throw Error("THREE.Vector4: index is out of range: "+J)}return this}getComponent(J){switch(J){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error("THREE.Vector4: index is out of range: "+J)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(J){return this.x=J.x,this.y=J.y,this.z=J.z,this.w=J.w!==void 0?J.w:1,this}add(J){return this.x+=J.x,this.y+=J.y,this.z+=J.z,this.w+=J.w,this}addScalar(J){return this.x+=J,this.y+=J,this.z+=J,this.w+=J,this}addVectors(J,Q){return this.x=J.x+Q.x,this.y=J.y+Q.y,this.z=J.z+Q.z,this.w=J.w+Q.w,this}addScaledVector(J,Q){return this.x+=J.x*Q,this.y+=J.y*Q,this.z+=J.z*Q,this.w+=J.w*Q,this}sub(J){return this.x-=J.x,this.y-=J.y,this.z-=J.z,this.w-=J.w,this}subScalar(J){return this.x-=J,this.y-=J,this.z-=J,this.w-=J,this}subVectors(J,Q){return this.x=J.x-Q.x,this.y=J.y-Q.y,this.z=J.z-Q.z,this.w=J.w-Q.w,this}multiply(J){return this.x*=J.x,this.y*=J.y,this.z*=J.z,this.w*=J.w,this}multiplyScalar(J){return this.x*=J,this.y*=J,this.z*=J,this.w*=J,this}applyMatrix4(J){let Q=this.x,$=this.y,Z=this.z,K=this.w,W=J.elements;return this.x=W[0]*Q+W[4]*$+W[8]*Z+W[12]*K,this.y=W[1]*Q+W[5]*$+W[9]*Z+W[13]*K,this.z=W[2]*Q+W[6]*$+W[10]*Z+W[14]*K,this.w=W[3]*Q+W[7]*$+W[11]*Z+W[15]*K,this}divide(J){return this.x/=J.x,this.y/=J.y,this.z/=J.z,this.w/=J.w,this}divideScalar(J){return this.multiplyScalar(1/J)}setAxisAngleFromQuaternion(J){this.w=2*Math.acos(J.w);let Q=Math.sqrt(1-J.w*J.w);if(Q<0.0001)this.x=1,this.y=0,this.z=0;else this.x=J.x/Q,this.y=J.y/Q,this.z=J.z/Q;return this}setAxisAngleFromRotationMatrix(J){let Q,$,Z,K,W=0.01,H=0.1,Y=J.elements,X=Y[0],U=Y[4],N=Y[8],E=Y[1],G=Y[5],D=Y[9],R=Y[2],k=Y[6],F=Y[10];if(Math.abs(U-E)<0.01&&Math.abs(N-R)<0.01&&Math.abs(D-k)<0.01){if(Math.abs(U+E)<0.1&&Math.abs(N+R)<0.1&&Math.abs(D+k)<0.1&&Math.abs(X+G+F-3)<0.1)return this.set(1,0,0,0),this;Q=Math.PI;let z=(X+1)/2,B=(G+1)/2,V=(F+1)/2,_=(U+E)/4,C=(N+R)/4,O=(D+k)/4;if(z>B&&z>V)if(z<0.01)$=0,Z=0.707106781,K=0.707106781;else $=Math.sqrt(z),Z=_/$,K=C/$;else if(B>V)if(B<0.01)$=0.707106781,Z=0,K=0.707106781;else Z=Math.sqrt(B),$=_/Z,K=O/Z;else if(V<0.01)$=0.707106781,Z=0.707106781,K=0;else K=Math.sqrt(V),$=C/K,Z=O/K;return this.set($,Z,K,Q),this}let q=Math.sqrt((k-D)*(k-D)+(N-R)*(N-R)+(E-U)*(E-U));if(Math.abs(q)<0.001)q=1;return this.x=(k-D)/q,this.y=(N-R)/q,this.z=(E-U)/q,this.w=Math.acos((X+G+F-1)/2),this}setFromMatrixPosition(J){let Q=J.elements;return this.x=Q[12],this.y=Q[13],this.z=Q[14],this.w=Q[15],this}min(J){return this.x=Math.min(this.x,J.x),this.y=Math.min(this.y,J.y),this.z=Math.min(this.z,J.z),this.w=Math.min(this.w,J.w),this}max(J){return this.x=Math.max(this.x,J.x),this.y=Math.max(this.y,J.y),this.z=Math.max(this.z,J.z),this.w=Math.max(this.w,J.w),this}clamp(J,Q){return this.x=n0(this.x,J.x,Q.x),this.y=n0(this.y,J.y,Q.y),this.z=n0(this.z,J.z,Q.z),this.w=n0(this.w,J.w,Q.w),this}clampScalar(J,Q){return this.x=n0(this.x,J,Q),this.y=n0(this.y,J,Q),this.z=n0(this.z,J,Q),this.w=n0(this.w,J,Q),this}clampLength(J,Q){let $=this.length();return this.divideScalar($||1).multiplyScalar(n0($,J,Q))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(J){return this.x*J.x+this.y*J.y+this.z*J.z+this.w*J.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(J){return this.normalize().multiplyScalar(J)}lerp(J,Q){return this.x+=(J.x-this.x)*Q,this.y+=(J.y-this.y)*Q,this.z+=(J.z-this.z)*Q,this.w+=(J.w-this.w)*Q,this}lerpVectors(J,Q,$){return this.x=J.x+(Q.x-J.x)*$,this.y=J.y+(Q.y-J.y)*$,this.z=J.z+(Q.z-J.z)*$,this.w=J.w+(Q.w-J.w)*$,this}equals(J){return J.x===this.x&&J.y===this.y&&J.z===this.z&&J.w===this.w}fromArray(J,Q=0){return this.x=J[Q],this.y=J[Q+1],this.z=J[Q+2],this.w=J[Q+3],this}toArray(J=[],Q=0){return J[Q]=this.x,J[Q+1]=this.y,J[Q+2]=this.z,J[Q+3]=this.w,J}fromBufferAttribute(J,Q){return this.x=J.getX(Q),this.y=J.getY(Q),this.z=J.getZ(Q),this.w=J.getW(Q),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class E$ extends I9{constructor(J=1,Q=1,$={}){super();$=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:1006,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},$),this.isRenderTarget=!0,this.width=J,this.height=Q,this.depth=$.depth,this.scissor=new DJ(0,0,J,Q),this.scissorTest=!1,this.viewport=new DJ(0,0,J,Q),this.textures=[];let Z=$.count;for(let K=0;K<Z;K++)this.textures[K]=new PJ({width:J,height:Q,depth:$.depth}),this.textures[K].isRenderTargetTexture=!0,this.textures[K].renderTarget=this;this._setTextureOptions($),this.depthBuffer=$.depthBuffer,this.stencilBuffer=$.stencilBuffer,this.resolveColorBuffer=$.resolveColorBuffer,this.resolveDepthBuffer=$.resolveDepthBuffer,this.resolveStencilBuffer=$.resolveStencilBuffer,this.storeMultisampledColorBuffer=$.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=$.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=$.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=$.depthTexture,this.samples=$.samples,this.multiview=$.multiview,this.useArrayDepthTexture=$.useArrayDepthTexture}_setTextureOptions(J={}){let Q={minFilter:1006,generateMipmaps:!1,flipY:!1,internalFormat:null};if(J.mapping!==void 0)Q.mapping=J.mapping;if(J.wrapS!==void 0)Q.wrapS=J.wrapS;if(J.wrapT!==void 0)Q.wrapT=J.wrapT;if(J.wrapR!==void 0)Q.wrapR=J.wrapR;if(J.magFilter!==void 0)Q.magFilter=J.magFilter;if(J.minFilter!==void 0)Q.minFilter=J.minFilter;if(J.format!==void 0)Q.format=J.format;if(J.type!==void 0)Q.type=J.type;if(J.anisotropy!==void 0)Q.anisotropy=J.anisotropy;if(J.colorSpace!==void 0)Q.colorSpace=J.colorSpace;if(J.flipY!==void 0)Q.flipY=J.flipY;if(J.generateMipmaps!==void 0)Q.generateMipmaps=J.generateMipmaps;if(J.mipmapsAutoUpdate!==void 0)Q.mipmapsAutoUpdate=J.mipmapsAutoUpdate;if(J.internalFormat!==void 0)Q.internalFormat=J.internalFormat;for(let $=0;$<this.textures.length;$++)this.textures[$].setValues(Q)}get texture(){return this.textures[0]}set texture(J){this.textures[0]=J}set depthTexture(J){if(this._depthTexture!==null&&this._depthTexture.renderTarget===this)this._depthTexture.renderTarget=null;if(J!==null&&J.renderTarget===null)J.renderTarget=this;this._depthTexture=J}get depthTexture(){return this._depthTexture}setSize(J,Q,$=1){if(this.width!==J||this.height!==Q||this.depth!==$){this.width=J,this.height=Q,this.depth=$;for(let Z=0,K=this.textures.length;Z<K;Z++)if(this.textures[Z].image.width=J,this.textures[Z].image.height=Q,this.textures[Z].image.depth=$,this.textures[Z].isData3DTexture!==!0)this.textures[Z].isArrayTexture=this.textures[Z].image.depth>1;this.dispose()}this.viewport.set(0,0,J,Q),this.scissor.set(0,0,J,Q)}clone(){return new this.constructor().copy(this)}copy(J){this.width=J.width,this.height=J.height,this.depth=J.depth,this.scissor.copy(J.scissor),this.scissorTest=J.scissorTest,this.viewport.copy(J.viewport),this.textures.length=0;for(let Q=0,$=J.textures.length;Q<$;Q++){this.textures[Q]=J.textures[Q].clone(),this.textures[Q].isRenderTargetTexture=!0,this.textures[Q].renderTarget=this;let Z=Object.assign({},J.textures[Q].image);this.textures[Q].source=new J7(Z)}if(this.depthBuffer=J.depthBuffer,this.stencilBuffer=J.stencilBuffer,this.resolveColorBuffer=J.resolveColorBuffer,this.resolveDepthBuffer=J.resolveDepthBuffer,this.resolveStencilBuffer=J.resolveStencilBuffer,this.storeMultisampledColorBuffer=J.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=J.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=J.storeMultisampledStencilBuffer,J.depthTexture!==null)if(J.depthTexture.renderTarget===J){let Q=J.depthTexture.clone();Q.renderTarget=null,this.depthTexture=Q}else this.depthTexture=J.depthTexture;else this.depthTexture=null;return this.samples=J.samples,this.multiview=J.multiview,this.useArrayDepthTexture=J.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}}class oJ extends E${constructor(J=1,Q=1,$={}){super(J,Q,$);this.isWebGLRenderTarget=!0}}class $6 extends PJ{constructor(J=null,Q=1,$=1,Z=1){super(null);this.isDataArrayTexture=!0,this.image={data:J,width:Q,height:$,depth:Z},this.magFilter=1003,this.minFilter=1003,this.wrapR=1001,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(J){return super.copy(J),this.wrapR=J.wrapR,this}addLayerUpdate(J){this.layerUpdates.add(J)}clearLayerUpdates(){this.layerUpdates.clear()}}class q$ extends PJ{constructor(J=null,Q=1,$=1,Z=1){super(null);this.isData3DTexture=!0,this.image={data:J,width:Q,height:$,depth:Z},this.magFilter=1003,this.minFilter=1003,this.wrapR=1001,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(J){return super.copy(J),this.wrapR=J.wrapR,this}}class JJ{static{this.prototype.isMatrix4=!0}constructor(J,Q,$,Z,K,W,H,Y,X,U,N,E,G,D,R,k){if(this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],J!==void 0)this.set(J,Q,$,Z,K,W,H,Y,X,U,N,E,G,D,R,k)}set(J,Q,$,Z,K,W,H,Y,X,U,N,E,G,D,R,k){let F=this.elements;return F[0]=J,F[4]=Q,F[8]=$,F[12]=Z,F[1]=K,F[5]=W,F[9]=H,F[13]=Y,F[2]=X,F[6]=U,F[10]=N,F[14]=E,F[3]=G,F[7]=D,F[11]=R,F[15]=k,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new JJ().fromArray(this.elements)}copy(J){let Q=this.elements,$=J.elements;return Q[0]=$[0],Q[1]=$[1],Q[2]=$[2],Q[3]=$[3],Q[4]=$[4],Q[5]=$[5],Q[6]=$[6],Q[7]=$[7],Q[8]=$[8],Q[9]=$[9],Q[10]=$[10],Q[11]=$[11],Q[12]=$[12],Q[13]=$[13],Q[14]=$[14],Q[15]=$[15],this}copyPosition(J){let Q=this.elements,$=J.elements;return Q[12]=$[12],Q[13]=$[13],Q[14]=$[14],this}setFromMatrix3(J){let Q=J.elements;return this.set(Q[0],Q[3],Q[6],0,Q[1],Q[4],Q[7],0,Q[2],Q[5],Q[8],0,0,0,0,1),this}extractBasis(J,Q,$){if(this.determinantAffine()===0)return J.set(1,0,0),Q.set(0,1,0),$.set(0,0,1),this;return J.setFromMatrixColumn(this,0),Q.setFromMatrixColumn(this,1),$.setFromMatrixColumn(this,2),this}makeBasis(J,Q,$){return this.set(J.x,Q.x,$.x,0,J.y,Q.y,$.y,0,J.z,Q.z,$.z,0,0,0,0,1),this}extractRotation(J){if(J.determinantAffine()===0)return this.identity();let Q=this.elements,$=J.elements,Z=1/N8.setFromMatrixColumn(J,0).length(),K=1/N8.setFromMatrixColumn(J,1).length(),W=1/N8.setFromMatrixColumn(J,2).length();return Q[0]=$[0]*Z,Q[1]=$[1]*Z,Q[2]=$[2]*Z,Q[3]=0,Q[4]=$[4]*K,Q[5]=$[5]*K,Q[6]=$[6]*K,Q[7]=0,Q[8]=$[8]*W,Q[9]=$[9]*W,Q[10]=$[10]*W,Q[11]=0,Q[12]=0,Q[13]=0,Q[14]=0,Q[15]=1,this}makeRotationFromEuler(J){let Q=this.elements,$=J.x,Z=J.y,K=J.z,W=Math.cos($),H=Math.sin($),Y=Math.cos(Z),X=Math.sin(Z),U=Math.cos(K),N=Math.sin(K);if(J.order==="XYZ"){let E=W*U,G=W*N,D=H*U,R=H*N;Q[0]=Y*U,Q[4]=-Y*N,Q[8]=X,Q[1]=G+D*X,Q[5]=E-R*X,Q[9]=-H*Y,Q[2]=R-E*X,Q[6]=D+G*X,Q[10]=W*Y}else if(J.order==="YXZ"){let E=Y*U,G=Y*N,D=X*U,R=X*N;Q[0]=E+R*H,Q[4]=D*H-G,Q[8]=W*X,Q[1]=W*N,Q[5]=W*U,Q[9]=-H,Q[2]=G*H-D,Q[6]=R+E*H,Q[10]=W*Y}else if(J.order==="ZXY"){let E=Y*U,G=Y*N,D=X*U,R=X*N;Q[0]=E-R*H,Q[4]=-W*N,Q[8]=D+G*H,Q[1]=G+D*H,Q[5]=W*U,Q[9]=R-E*H,Q[2]=-W*X,Q[6]=H,Q[10]=W*Y}else if(J.order==="ZYX"){let E=W*U,G=W*N,D=H*U,R=H*N;Q[0]=Y*U,Q[4]=D*X-G,Q[8]=E*X+R,Q[1]=Y*N,Q[5]=R*X+E,Q[9]=G*X-D,Q[2]=-X,Q[6]=H*Y,Q[10]=W*Y}else if(J.order==="YZX"){let E=W*Y,G=W*X,D=H*Y,R=H*X;Q[0]=Y*U,Q[4]=R-E*N,Q[8]=D*N+G,Q[1]=N,Q[5]=W*U,Q[9]=-H*U,Q[2]=-X*U,Q[6]=G*N+D,Q[10]=E-R*N}else if(J.order==="XZY"){let E=W*Y,G=W*X,D=H*Y,R=H*X;Q[0]=Y*U,Q[4]=-N,Q[8]=X*U,Q[1]=E*N+R,Q[5]=W*U,Q[9]=G*N-D,Q[2]=D*N-G,Q[6]=H*U,Q[10]=R*N+E}return Q[3]=0,Q[7]=0,Q[11]=0,Q[12]=0,Q[13]=0,Q[14]=0,Q[15]=1,this}makeRotationFromQuaternion(J){return this.compose(NH,J,EH)}lookAt(J,Q,$){let Z=this.elements;if(mJ.subVectors(J,Q),mJ.lengthSq()===0)mJ.z=1;if(mJ.normalize(),C9.crossVectors($,mJ),C9.lengthSq()===0){if(Math.abs($.z)===1)mJ.x+=0.0001;else mJ.z+=0.0001;mJ.normalize(),C9.crossVectors($,mJ)}return C9.normalize(),D7.crossVectors(mJ,C9),Z[0]=C9.x,Z[4]=D7.x,Z[8]=mJ.x,Z[1]=C9.y,Z[5]=D7.y,Z[9]=mJ.y,Z[2]=C9.z,Z[6]=D7.z,Z[10]=mJ.z,this}multiply(J){return this.multiplyMatrices(this,J)}premultiply(J){return this.multiplyMatrices(J,this)}multiplyMatrices(J,Q){let $=J.elements,Z=Q.elements,K=this.elements,W=$[0],H=$[4],Y=$[8],X=$[12],U=$[1],N=$[5],E=$[9],G=$[13],D=$[2],R=$[6],k=$[10],F=$[14],q=$[3],z=$[7],B=$[11],V=$[15],_=Z[0],C=Z[4],O=Z[8],I=Z[12],P=Z[1],f=Z[5],S=Z[9],p=Z[13],a=Z[2],w=Z[6],c=Z[10],n=Z[14],x=Z[3],K0=Z[7],d=Z[11],r=Z[15];return K[0]=W*_+H*P+Y*a+X*x,K[4]=W*C+H*f+Y*w+X*K0,K[8]=W*O+H*S+Y*c+X*d,K[12]=W*I+H*p+Y*n+X*r,K[1]=U*_+N*P+E*a+G*x,K[5]=U*C+N*f+E*w+G*K0,K[9]=U*O+N*S+E*c+G*d,K[13]=U*I+N*p+E*n+G*r,K[2]=D*_+R*P+k*a+F*x,K[6]=D*C+R*f+k*w+F*K0,K[10]=D*O+R*S+k*c+F*d,K[14]=D*I+R*p+k*n+F*r,K[3]=q*_+z*P+B*a+V*x,K[7]=q*C+z*f+B*w+V*K0,K[11]=q*O+z*S+B*c+V*d,K[15]=q*I+z*p+B*n+V*r,this}multiplyScalar(J){let Q=this.elements;return Q[0]*=J,Q[4]*=J,Q[8]*=J,Q[12]*=J,Q[1]*=J,Q[5]*=J,Q[9]*=J,Q[13]*=J,Q[2]*=J,Q[6]*=J,Q[10]*=J,Q[14]*=J,Q[3]*=J,Q[7]*=J,Q[11]*=J,Q[15]*=J,this}determinant(){let J=this.elements,Q=J[0],$=J[4],Z=J[8],K=J[12],W=J[1],H=J[5],Y=J[9],X=J[13],U=J[2],N=J[6],E=J[10],G=J[14],D=J[3],R=J[7],k=J[11],F=J[15],q=Y*G-X*E,z=H*G-X*N,B=H*E-Y*N,V=W*G-X*U,_=W*E-Y*U,C=W*N-H*U;return Q*(R*q-k*z+F*B)-$*(D*q-k*V+F*_)+Z*(D*z-R*V+F*C)-K*(D*B-R*_+k*C)}determinantAffine(){let J=this.elements,Q=J[0],$=J[4],Z=J[8],K=J[1],W=J[5],H=J[9],Y=J[2],X=J[6],U=J[10];return Q*(W*U-H*X)-$*(K*U-H*Y)+Z*(K*X-W*Y)}transpose(){let J=this.elements,Q;return Q=J[1],J[1]=J[4],J[4]=Q,Q=J[2],J[2]=J[8],J[8]=Q,Q=J[6],J[6]=J[9],J[9]=Q,Q=J[3],J[3]=J[12],J[12]=Q,Q=J[7],J[7]=J[13],J[13]=Q,Q=J[11],J[11]=J[14],J[14]=Q,this}setPosition(J,Q,$){let Z=this.elements;if(J.isVector3)Z[12]=J.x,Z[13]=J.y,Z[14]=J.z;else Z[12]=J,Z[13]=Q,Z[14]=$;return this}invert(){let J=this.elements,Q=J[0],$=J[1],Z=J[2],K=J[3],W=J[4],H=J[5],Y=J[6],X=J[7],U=J[8],N=J[9],E=J[10],G=J[11],D=J[12],R=J[13],k=J[14],F=J[15],q=Q*H-$*W,z=Q*Y-Z*W,B=Q*X-K*W,V=$*Y-Z*H,_=$*X-K*H,C=Z*X-K*Y,O=U*R-N*D,I=U*k-E*D,P=U*F-G*D,f=N*k-E*R,S=N*F-G*R,p=E*F-G*k,a=q*p-z*S+B*f+V*P-_*I+C*O;if(a===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let w=1/a;return J[0]=(H*p-Y*S+X*f)*w,J[1]=(Z*S-$*p-K*f)*w,J[2]=(R*C-k*_+F*V)*w,J[3]=(E*_-N*C-G*V)*w,J[4]=(Y*P-W*p-X*I)*w,J[5]=(Q*p-Z*P+K*I)*w,J[6]=(k*B-D*C-F*z)*w,J[7]=(U*C-E*B+G*z)*w,J[8]=(W*S-H*P+X*O)*w,J[9]=($*P-Q*S-K*O)*w,J[10]=(D*_-R*B+F*q)*w,J[11]=(N*B-U*_-G*q)*w,J[12]=(H*I-W*f-Y*O)*w,J[13]=(Q*f-$*I+Z*O)*w,J[14]=(R*z-D*V-k*q)*w,J[15]=(U*V-N*z+E*q)*w,this}scale(J){let Q=this.elements,$=J.x,Z=J.y,K=J.z;return Q[0]*=$,Q[4]*=Z,Q[8]*=K,Q[1]*=$,Q[5]*=Z,Q[9]*=K,Q[2]*=$,Q[6]*=Z,Q[10]*=K,Q[3]*=$,Q[7]*=Z,Q[11]*=K,this}getMaxScaleOnAxis(){let J=this.elements,Q=J[0]*J[0]+J[1]*J[1]+J[2]*J[2],$=J[4]*J[4]+J[5]*J[5]+J[6]*J[6],Z=J[8]*J[8]+J[9]*J[9]+J[10]*J[10];return Math.sqrt(Math.max(Q,$,Z))}makeTranslation(J,Q,$){if(J.isVector3)this.set(1,0,0,J.x,0,1,0,J.y,0,0,1,J.z,0,0,0,1);else this.set(1,0,0,J,0,1,0,Q,0,0,1,$,0,0,0,1);return this}makeRotationX(J){let Q=Math.cos(J),$=Math.sin(J);return this.set(1,0,0,0,0,Q,-$,0,0,$,Q,0,0,0,0,1),this}makeRotationY(J){let Q=Math.cos(J),$=Math.sin(J);return this.set(Q,0,$,0,0,1,0,0,-$,0,Q,0,0,0,0,1),this}makeRotationZ(J){let Q=Math.cos(J),$=Math.sin(J);return this.set(Q,-$,0,0,$,Q,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(J,Q){let $=Math.cos(Q),Z=Math.sin(Q),K=1-$,W=J.x,H=J.y,Y=J.z,X=K*W,U=K*H;return this.set(X*W+$,X*H-Z*Y,X*Y+Z*H,0,X*H+Z*Y,U*H+$,U*Y-Z*W,0,X*Y-Z*H,U*Y+Z*W,K*Y*Y+$,0,0,0,0,1),this}makeScale(J,Q,$){return this.set(J,0,0,0,0,Q,0,0,0,0,$,0,0,0,0,1),this}makeShear(J,Q,$,Z,K,W){return this.set(1,$,K,0,J,1,W,0,Q,Z,1,0,0,0,0,1),this}compose(J,Q,$){let Z=this.elements,K=Q._x,W=Q._y,H=Q._z,Y=Q._w,X=K+K,U=W+W,N=H+H,E=K*X,G=K*U,D=K*N,R=W*U,k=W*N,F=H*N,q=Y*X,z=Y*U,B=Y*N,V=$.x,_=$.y,C=$.z;return Z[0]=(1-(R+F))*V,Z[1]=(G+B)*V,Z[2]=(D-z)*V,Z[3]=0,Z[4]=(G-B)*_,Z[5]=(1-(E+F))*_,Z[6]=(k+q)*_,Z[7]=0,Z[8]=(D+z)*C,Z[9]=(k-q)*C,Z[10]=(1-(E+R))*C,Z[11]=0,Z[12]=J.x,Z[13]=J.y,Z[14]=J.z,Z[15]=1,this}decompose(J,Q,$){let Z=this.elements;J.x=Z[12],J.y=Z[13],J.z=Z[14];let K=this.determinantAffine();if(K===0)return $.set(1,1,1),Q.identity(),this;let W=N8.set(Z[0],Z[1],Z[2]).length(),H=N8.set(Z[4],Z[5],Z[6]).length(),Y=N8.set(Z[8],Z[9],Z[10]).length();if(K<0)W=-W;eJ.copy(this);let X=1/W,U=1/H,N=1/Y;return eJ.elements[0]*=X,eJ.elements[1]*=X,eJ.elements[2]*=X,eJ.elements[4]*=U,eJ.elements[5]*=U,eJ.elements[6]*=U,eJ.elements[8]*=N,eJ.elements[9]*=N,eJ.elements[10]*=N,Q.setFromRotationMatrix(eJ),$.x=W,$.y=H,$.z=Y,this}makePerspective(J,Q,$,Z,K,W,H=2000,Y=!1){let X=this.elements,U=2*K/(Q-J),N=2*K/($-Z),E=(Q+J)/(Q-J),G=($+Z)/($-Z),D,R;if(Y)D=K/(W-K),R=W*K/(W-K);else if(H===2000)D=-(W+K)/(W-K),R=-2*W*K/(W-K);else if(H===2001)D=-W/(W-K),R=-W*K/(W-K);else throw Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+H);return X[0]=U,X[4]=0,X[8]=E,X[12]=0,X[1]=0,X[5]=N,X[9]=G,X[13]=0,X[2]=0,X[6]=0,X[10]=D,X[14]=R,X[3]=0,X[7]=0,X[11]=-1,X[15]=0,this}makeOrthographic(J,Q,$,Z,K,W,H=2000,Y=!1){let X=this.elements,U=2/(Q-J),N=2/($-Z),E=-(Q+J)/(Q-J),G=-($+Z)/($-Z),D,R;if(Y)D=1/(W-K),R=W/(W-K);else if(H===2000)D=-2/(W-K),R=-(W+K)/(W-K);else if(H===2001)D=-1/(W-K),R=-K/(W-K);else throw Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+H);return X[0]=U,X[4]=0,X[8]=0,X[12]=E,X[1]=0,X[5]=N,X[9]=0,X[13]=G,X[2]=0,X[6]=0,X[10]=D,X[14]=R,X[3]=0,X[7]=0,X[11]=0,X[15]=1,this}equals(J){let Q=this.elements,$=J.elements;for(let Z=0;Z<16;Z++)if(Q[Z]!==$[Z])return!1;return!0}fromArray(J,Q=0){for(let $=0;$<16;$++)this.elements[$]=J[$+Q];return this}toArray(J=[],Q=0){let $=this.elements;return J[Q]=$[0],J[Q+1]=$[1],J[Q+2]=$[2],J[Q+3]=$[3],J[Q+4]=$[4],J[Q+5]=$[5],J[Q+6]=$[6],J[Q+7]=$[7],J[Q+8]=$[8],J[Q+9]=$[9],J[Q+10]=$[10],J[Q+11]=$[11],J[Q+12]=$[12],J[Q+13]=$[13],J[Q+14]=$[14],J[Q+15]=$[15],J}}var N8=new j,eJ=new JJ,NH=new j(0,0,0),EH=new j(1,1,1),C9=new j,D7=new j,mJ=new j,qZ=new JJ,FZ=new yJ;class dJ{constructor(J=0,Q=0,$=0,Z=dJ.DEFAULT_ORDER){this.isEuler=!0,this._x=J,this._y=Q,this._z=$,this._order=Z}get x(){return this._x}set x(J){this._x=J,this._onChangeCallback()}get y(){return this._y}set y(J){this._y=J,this._onChangeCallback()}get z(){return this._z}set z(J){this._z=J,this._onChangeCallback()}get order(){return this._order}set order(J){this._order=J,this._onChangeCallback()}set(J,Q,$,Z=this._order){return this._x=J,this._y=Q,this._z=$,this._order=Z,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(J){return this._x=J._x,this._y=J._y,this._z=J._z,this._order=J._order,this._onChangeCallback(),this}setFromRotationMatrix(J,Q=this._order,$=!0){let Z=J.elements,K=Z[0],W=Z[4],H=Z[8],Y=Z[1],X=Z[5],U=Z[9],N=Z[2],E=Z[6],G=Z[10];switch(Q){case"XYZ":if(this._y=Math.asin(n0(H,-1,1)),Math.abs(H)<0.9999999)this._x=Math.atan2(-U,G),this._z=Math.atan2(-W,K);else this._x=Math.atan2(E,X),this._z=0;break;case"YXZ":if(this._x=Math.asin(-n0(U,-1,1)),Math.abs(U)<0.9999999)this._y=Math.atan2(H,G),this._z=Math.atan2(Y,X);else this._y=Math.atan2(-N,K),this._z=0;break;case"ZXY":if(this._x=Math.asin(n0(E,-1,1)),Math.abs(E)<0.9999999)this._y=Math.atan2(-N,G),this._z=Math.atan2(-W,X);else this._y=0,this._z=Math.atan2(Y,K);break;case"ZYX":if(this._y=Math.asin(-n0(N,-1,1)),Math.abs(N)<0.9999999)this._x=Math.atan2(E,G),this._z=Math.atan2(Y,K);else this._x=0,this._z=Math.atan2(-W,X);break;case"YZX":if(this._z=Math.asin(n0(Y,-1,1)),Math.abs(Y)<0.9999999)this._x=Math.atan2(-U,X),this._y=Math.atan2(-N,K);else this._x=0,this._y=Math.atan2(H,G);break;case"XZY":if(this._z=Math.asin(-n0(W,-1,1)),Math.abs(W)<0.9999999)this._x=Math.atan2(E,X),this._y=Math.atan2(H,K);else this._x=Math.atan2(-U,G),this._y=0;break;default:T0("Euler: .setFromRotationMatrix() encountered an unknown order: "+Q)}if(this._order=Q,$===!0)this._onChangeCallback();return this}setFromQuaternion(J,Q,$){return qZ.makeRotationFromQuaternion(J),this.setFromRotationMatrix(qZ,Q,$)}setFromVector3(J,Q=this._order){return this.set(J.x,J.y,J.z,Q)}reorder(J){return FZ.setFromEuler(this),this.setFromQuaternion(FZ,J)}equals(J){return J._x===this._x&&J._y===this._y&&J._z===this._z&&J._order===this._order}fromArray(J){if(this._x=J[0],this._y=J[1],this._z=J[2],J[3]!==void 0)this._order=J[3];return this._onChangeCallback(),this}toArray(J=[],Q=0){return J[Q]=this._x,J[Q+1]=this._y,J[Q+2]=this._z,J[Q+3]=this._order,J}_onChange(J){return this._onChangeCallback=J,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}dJ.DEFAULT_ORDER="XYZ";class Z6{constructor(){this.mask=1}set(J){this.mask=(1<<J|0)>>>0}enable(J){this.mask|=1<<J|0}enableAll(){this.mask=-1}toggle(J){this.mask^=1<<J|0}disable(J){this.mask&=~(1<<J|0)}disableAll(){this.mask=0}test(J){return(this.mask&J.mask)!==0}isEnabled(J){return(this.mask&(1<<J|0))!==0}}var qH=0,DZ=new j,E8=new yJ,O9=new JJ,O7=new j,f8=new j,FH=new j,DH=new yJ,OZ=new j(1,0,0),RZ=new j(0,1,0),MZ=new j(0,0,1),kZ={type:"added"},OH={type:"removed"},q8={type:"childadded",child:null},h6={type:"childremoved",child:null};class RJ extends I9{constructor(){super();this.isObject3D=!0,Object.defineProperty(this,"id",{value:qH++}),this.uuid=j8(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=RJ.DEFAULT_UP.clone();let J=new j,Q=new dJ,$=new yJ,Z=new j(1,1,1);function K(){$.setFromEuler(Q,!1)}function W(){Q.setFromQuaternion($,void 0,!1)}Q._onChange(K),$._onChange(W),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:J},rotation:{configurable:!0,enumerable:!0,value:Q},quaternion:{configurable:!0,enumerable:!0,value:$},scale:{configurable:!0,enumerable:!0,value:Z},modelViewMatrix:{value:new JJ},normalMatrix:{value:new m0}}),this.matrix=new JJ,this.matrixWorld=new JJ,this.matrixAutoUpdate=RJ.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=RJ.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Z6,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(J){if(this.matrixAutoUpdate)this.updateMatrix();if(this.matrix.premultiply(J),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null)this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(J){return this.quaternion.premultiply(J),this}setRotationFromAxisAngle(J,Q){this.quaternion.setFromAxisAngle(J,Q)}setRotationFromEuler(J){this.quaternion.setFromEuler(J,!0)}setRotationFromMatrix(J){this.quaternion.setFromRotationMatrix(J)}setRotationFromQuaternion(J){this.quaternion.copy(J)}rotateOnAxis(J,Q){return E8.setFromAxisAngle(J,Q),this.quaternion.multiply(E8),this}rotateOnWorldAxis(J,Q){return E8.setFromAxisAngle(J,Q),this.quaternion.premultiply(E8),this}rotateX(J){return this.rotateOnAxis(OZ,J)}rotateY(J){return this.rotateOnAxis(RZ,J)}rotateZ(J){return this.rotateOnAxis(MZ,J)}translateOnAxis(J,Q){return DZ.copy(J).applyQuaternion(this.quaternion),this.position.add(DZ.multiplyScalar(Q)),this}translateX(J){return this.translateOnAxis(OZ,J)}translateY(J){return this.translateOnAxis(RZ,J)}translateZ(J){return this.translateOnAxis(MZ,J)}localToWorld(J){return this.updateWorldMatrix(!0,!1),J.applyMatrix4(this.matrixWorld)}worldToLocal(J){return this.updateWorldMatrix(!0,!1),J.applyMatrix4(O9.copy(this.matrixWorld).invert())}lookAt(J,Q,$){if(J.isVector3)O7.copy(J);else O7.set(J,Q,$);let Z=this.parent;if(this.updateWorldMatrix(!0,!1),f8.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight)O9.lookAt(f8,O7,this.up);else O9.lookAt(O7,f8,this.up);if(this.quaternion.setFromRotationMatrix(O9),Z)O9.extractRotation(Z.matrixWorld),E8.setFromRotationMatrix(O9),this.quaternion.premultiply(E8.invert())}add(J){if(arguments.length>1){for(let Q=0;Q<arguments.length;Q++)this.add(arguments[Q]);return this}if(J===this)return g0("Object3D.add: object can't be added as a child of itself.",J),this;if(J&&J.isObject3D)J.removeFromParent(),J.parent=this,this.children.push(J),J.dispatchEvent(kZ),q8.child=J,this.dispatchEvent(q8),q8.child=null;else g0("Object3D.add: object not an instance of THREE.Object3D.",J);return this}remove(J){if(arguments.length>1){for(let $=0;$<arguments.length;$++)this.remove(arguments[$]);return this}let Q=this.children.indexOf(J);if(Q!==-1)J.parent=null,this.children.splice(Q,1),J.dispatchEvent(OH),h6.child=J,this.dispatchEvent(h6),h6.child=null;return this}removeFromParent(){let J=this.parent;if(J!==null)J.remove(this);return this}clear(){return this.remove(...this.children)}attach(J){if(this.updateWorldMatrix(!0,!1),O9.copy(this.matrixWorld).invert(),J.parent!==null)J.parent.updateWorldMatrix(!0,!1),O9.multiply(J.parent.matrixWorld);return J.applyMatrix4(O9),J.removeFromParent(),J.parent=this,this.children.push(J),J.updateWorldMatrix(!1,!0),J.dispatchEvent(kZ),q8.child=J,this.dispatchEvent(q8),q8.child=null,this}getObjectById(J){return this.getObjectByProperty("id",J)}getObjectByName(J){return this.getObjectByProperty("name",J)}getObjectByProperty(J,Q){if(this[J]===Q)return this;for(let $=0,Z=this.children.length;$<Z;$++){let W=this.children[$].getObjectByProperty(J,Q);if(W!==void 0)return W}return}getObjectsByProperty(J,Q,$=[]){if(this[J]===Q)$.push(this);let Z=this.children;for(let K=0,W=Z.length;K<W;K++)Z[K].getObjectsByProperty(J,Q,$);return $}getWorldPosition(J){return this.updateWorldMatrix(!0,!1),J.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(J){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(f8,J,FH),J}getWorldScale(J){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(f8,DH,J),J}getWorldDirection(J){this.updateWorldMatrix(!0,!1);let Q=this.matrixWorld.elements;return J.set(Q[8],Q[9],Q[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(J){J(this);let Q=this.children;for(let $=0,Z=Q.length;$<Z;$++)Q[$].traverse(J)}traverseVisible(J){if(this.visible===!1)return;J(this);let Q=this.children;for(let $=0,Z=Q.length;$<Z;$++)Q[$].traverseVisible(J)}traverseAncestors(J){let Q=this.parent;if(Q!==null)J(Q),Q.traverseAncestors(J)}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let J=this.pivot;if(J!==null){let{x:Q,y:$,z:Z}=J,K=this.matrix.elements;K[12]+=Q-K[0]*Q-K[4]*$-K[8]*Z,K[13]+=$-K[1]*Q-K[5]*$-K[9]*Z,K[14]+=Z-K[2]*Q-K[6]*$-K[10]*Z}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(J){if(this.matrixAutoUpdate)this.updateMatrix();if(this.matrixWorldNeedsUpdate||J){if(this.matrixWorldAutoUpdate===!0)if(this.parent===null)this.matrixWorld.copy(this.matrix);else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix);this.matrixWorldNeedsUpdate=!1,J=!0}let Q=this.children;for(let $=0,Z=Q.length;$<Z;$++)Q[$].updateMatrixWorld(J)}updateWorldMatrix(J,Q,$=!1){let Z=this.parent;if(J===!0&&Z!==null)Z.updateWorldMatrix(!0,!1);if(this.matrixAutoUpdate)this.updateMatrix();if(this.matrixWorldNeedsUpdate||$){if(this.matrixWorldAutoUpdate===!0)if(this.parent===null)this.matrixWorld.copy(this.matrix);else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix);this.matrixWorldNeedsUpdate=!1,$=!0}if(Q===!0){let K=this.children;for(let W=0,H=K.length;W<H;W++)K[W].updateWorldMatrix(!1,!0,$)}}toJSON(J){let Q=J===void 0||typeof J==="string",$={};if(Q)J={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},$.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"};let Z={};if(Z.uuid=this.uuid,Z.type=this.type,Z.name=this.name,Z.castShadow=this.castShadow,Z.receiveShadow=this.receiveShadow,Z.visible=this.visible,Z.frustumCulled=this.frustumCulled,Z.renderOrder=this.renderOrder,Z.static=this.static,Z.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0)Z.userData=this.userData;if(Z.layers=this.layers.mask,Z.matrix=this.matrix.toArray(),Z.up=this.up.toArray(),this.pivot!==null)Z.pivot=this.pivot.toArray();if(this.morphTargetDictionary!==void 0)Z.morphTargetDictionary=Object.assign({},this.morphTargetDictionary);if(this.morphTargetInfluences!==void 0)Z.morphTargetInfluences=this.morphTargetInfluences.slice();if(this.isInstancedMesh){if(Z.type="InstancedMesh",Z.count=this.count,Z.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null)Z.instanceColor=this.instanceColor.toJSON()}if(this.isBatchedMesh){if(Z.type="BatchedMesh",Z.perObjectFrustumCulled=this.perObjectFrustumCulled,Z.sortObjects=this.sortObjects,Z.drawRanges=this._drawRanges,Z.reservedRanges=this._reservedRanges,Z.geometryInfo=this._geometryInfo.map((H)=>({...H,boundingBox:H.boundingBox?H.boundingBox.toJSON():void 0,boundingSphere:H.boundingSphere?H.boundingSphere.toJSON():void 0})),Z.instanceInfo=this._instanceInfo.map((H)=>({...H})),Z.availableInstanceIds=this._availableInstanceIds.slice(),Z.availableGeometryIds=this._availableGeometryIds.slice(),Z.nextIndexStart=this._nextIndexStart,Z.nextVertexStart=this._nextVertexStart,Z.geometryCount=this._geometryCount,Z.maxInstanceCount=this._maxInstanceCount,Z.maxVertexCount=this._maxVertexCount,Z.maxIndexCount=this._maxIndexCount,Z.geometryInitialized=this._geometryInitialized,Z.matricesTexture=this._matricesTexture.toJSON(J),Z.indirectTexture=this._indirectTexture.toJSON(J),this._colorsTexture!==null)Z.colorsTexture=this._colorsTexture.toJSON(J);if(this.boundingSphere!==null)Z.boundingSphere=this.boundingSphere.toJSON();if(this.boundingBox!==null)Z.boundingBox=this.boundingBox.toJSON()}function K(H,Y){if(H[Y.uuid]===void 0)H[Y.uuid]=Y.toJSON(J);return Y.uuid}if(this.isScene){if(this.background){if(this.background.isColor)Z.background=this.background.toJSON();else if(this.background.isTexture)Z.background=this.background.toJSON(J).uuid}if(this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0)Z.environment=this.environment.toJSON(J).uuid}else if(this.isMesh||this.isLine||this.isPoints){Z.geometry=K(J.geometries,this.geometry);let H=this.geometry.parameters;if(H!==void 0&&H.shapes!==void 0){let Y=H.shapes;if(Array.isArray(Y))for(let X=0,U=Y.length;X<U;X++){let N=Y[X];K(J.shapes,N)}else K(J.shapes,Y)}}if(this.isSkinnedMesh){if(Z.bindMode=this.bindMode,Z.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0)K(J.skeletons,this.skeleton),Z.skeleton=this.skeleton.uuid}if(this.material!==void 0)if(Array.isArray(this.material)){let H=[];for(let Y=0,X=this.material.length;Y<X;Y++)H.push(K(J.materials,this.material[Y]));Z.material=H}else Z.material=K(J.materials,this.material);if(this.children.length>0){Z.children=[];for(let H=0;H<this.children.length;H++)Z.children.push(this.children[H].toJSON(J).object)}if(this.animations.length>0){Z.animations=[];for(let H=0;H<this.animations.length;H++){let Y=this.animations[H];Z.animations.push(K(J.animations,Y))}}if(Q){let H=W(J.geometries),Y=W(J.materials),X=W(J.textures),U=W(J.images),N=W(J.shapes),E=W(J.skeletons),G=W(J.animations),D=W(J.nodes);if(H.length>0)$.geometries=H;if(Y.length>0)$.materials=Y;if(X.length>0)$.textures=X;if(U.length>0)$.images=U;if(N.length>0)$.shapes=N;if(E.length>0)$.skeletons=E;if(G.length>0)$.animations=G;if(D.length>0)$.nodes=D}return $.object=Z,$;function W(H){let Y=[];for(let X in H){let U=H[X];delete U.metadata,Y.push(U)}return Y}}clone(J){return new this.constructor().copy(this,J)}copy(J,Q=!0){if(this.name=J.name,this.up.copy(J.up),this.position.copy(J.position),this.rotation.order=J.rotation.order,this.quaternion.copy(J.quaternion),this.scale.copy(J.scale),this.pivot=J.pivot!==null?J.pivot.clone():null,this.matrix.copy(J.matrix),this.matrixWorld.copy(J.matrixWorld),this.matrixAutoUpdate=J.matrixAutoUpdate,this.matrixWorldAutoUpdate=J.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=J.matrixWorldNeedsUpdate,this.layers.mask=J.layers.mask,this.visible=J.visible,this.castShadow=J.castShadow,this.receiveShadow=J.receiveShadow,this.frustumCulled=J.frustumCulled,this.renderOrder=J.renderOrder,this.static=J.static,this.animations=J.animations.slice(),this.userData=JSON.parse(JSON.stringify(J.userData)),Q===!0)for(let $=0;$<J.children.length;$++){let Z=J.children[$];this.add(Z.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}}RJ.DEFAULT_UP=new j(0,1,0);RJ.DEFAULT_MATRIX_AUTO_UPDATE=!0;RJ.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;class Y9 extends RJ{constructor(){super();this.isGroup=!0,this.type="Group"}}var RH={type:"move"};class Q7{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){if(this._hand===null)this._hand=new Y9,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1};return this._hand}getTargetRaySpace(){if(this._targetRay===null)this._targetRay=new Y9,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new j,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new j;return this._targetRay}getGripSpace(){if(this._grip===null)this._grip=new Y9,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new j,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new j,this._grip.eventsEnabled=!1;return this._grip}dispatchEvent(J){if(this._targetRay!==null)this._targetRay.dispatchEvent(J);if(this._grip!==null)this._grip.dispatchEvent(J);if(this._hand!==null)this._hand.dispatchEvent(J);return this}connect(J){if(J&&J.hand){let Q=this._hand;if(Q)for(let $ of J.hand.values())this._getHandJoint(Q,$)}return this.dispatchEvent({type:"connected",data:J}),this}disconnect(J){if(this.dispatchEvent({type:"disconnected",data:J}),this._targetRay!==null)this._targetRay.visible=!1;if(this._grip!==null)this._grip.visible=!1;if(this._hand!==null)this._hand.visible=!1;return this}update(J,Q,$){let Z=null,K=null,W=null,H=this._targetRay,Y=this._grip,X=this._hand;if(J&&Q.session.visibilityState!=="visible-blurred"){if(X&&J.hand){W=!0;for(let R of J.hand.values()){let k=Q.getJointPose(R,$),F=this._getHandJoint(X,R);if(k!==null)F.matrix.fromArray(k.transform.matrix),F.matrix.decompose(F.position,F.quaternion,F.scale),F.matrixWorldNeedsUpdate=!0,F.jointRadius=k.radius;F.visible=k!==null}let U=X.joints["index-finger-tip"],N=X.joints["thumb-tip"],E=U.position.distanceTo(N.position),G=0.02,D=0.005;if(X.inputState.pinching&&E>G+D)X.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:J.handedness,target:this});else if(!X.inputState.pinching&&E<=G-D)X.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:J.handedness,target:this})}else if(Y!==null&&J.gripSpace){if(K=Q.getPose(J.gripSpace,$),K!==null){if(Y.matrix.fromArray(K.transform.matrix),Y.matrix.decompose(Y.position,Y.quaternion,Y.scale),Y.matrixWorldNeedsUpdate=!0,K.linearVelocity)Y.hasLinearVelocity=!0,Y.linearVelocity.copy(K.linearVelocity);else Y.hasLinearVelocity=!1;if(K.angularVelocity)Y.hasAngularVelocity=!0,Y.angularVelocity.copy(K.angularVelocity);else Y.hasAngularVelocity=!1;if(Y.eventsEnabled)Y.dispatchEvent({type:"gripUpdated",data:J,target:this})}}if(H!==null){if(Z=Q.getPose(J.targetRaySpace,$),Z===null&&K!==null)Z=K;if(Z!==null){if(H.matrix.fromArray(Z.transform.matrix),H.matrix.decompose(H.position,H.quaternion,H.scale),H.matrixWorldNeedsUpdate=!0,Z.linearVelocity)H.hasLinearVelocity=!0,H.linearVelocity.copy(Z.linearVelocity);else H.hasLinearVelocity=!1;if(Z.angularVelocity)H.hasAngularVelocity=!0,H.angularVelocity.copy(Z.angularVelocity);else H.hasAngularVelocity=!1;this.dispatchEvent(RH)}}}if(H!==null)H.visible=Z!==null;if(Y!==null)Y.visible=K!==null;if(X!==null)X.visible=W!==null;return this}_getHandJoint(J,Q){if(J.joints[Q.jointName]===void 0){let $=new Y9;$.matrixAutoUpdate=!1,$.visible=!1,J.joints[Q.jointName]=$,J.add($)}return J.joints[Q.jointName]}}var dK={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},P9={h:0,s:0,l:0},R7={h:0,s:0,l:0};function b6(J,Q,$){if($<0)$+=1;if($>1)$-=1;if($<0.16666666666666666)return J+(Q-J)*6*$;if($<0.5)return Q;if($<0.6666666666666666)return J+(Q-J)*6*(0.6666666666666666-$);return J}class o0{constructor(J,Q,$){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(J,Q,$)}set(J,Q,$){if(Q===void 0&&$===void 0){let Z=J;if(Z&&Z.isColor)this.copy(Z);else if(typeof Z==="number")this.setHex(Z);else if(typeof Z==="string")this.setStyle(Z)}else this.setRGB(J,Q,$);return this}setScalar(J){return this.r=J,this.g=J,this.b=J,this}setHex(J,Q="srgb"){return J=Math.floor(J),this.r=(J>>16&255)/255,this.g=(J>>8&255)/255,this.b=(J&255)/255,e0.colorSpaceToWorking(this,Q),this}setRGB(J,Q,$,Z=e0.workingColorSpace){return this.r=J,this.g=Q,this.b=$,e0.colorSpaceToWorking(this,Z),this}setHSL(J,Q,$,Z=e0.workingColorSpace){if(J=WH(J,1),Q=n0(Q,0,1),$=n0($,0,1),Q===0)this.r=this.g=this.b=$;else{let K=$<=0.5?$*(1+Q):$+Q-$*Q,W=2*$-K;this.r=b6(W,K,J+0.3333333333333333),this.g=b6(W,K,J),this.b=b6(W,K,J-0.3333333333333333)}return e0.colorSpaceToWorking(this,Z),this}setStyle(J,Q="srgb"){function $(K){if(K===void 0)return;if(parseFloat(K)<1)T0("Color: Alpha component of "+J+" will be ignored.")}let Z;if(Z=/^(\w+)\(([^\)]*)\)/.exec(J)){let K,W=Z[1],H=Z[2];switch(W){case"rgb":case"rgba":if(K=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(H))return $(K[4]),this.setRGB(Math.min(255,parseInt(K[1],10))/255,Math.min(255,parseInt(K[2],10))/255,Math.min(255,parseInt(K[3],10))/255,Q);if(K=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(H))return $(K[4]),this.setRGB(Math.min(100,parseFloat(K[1]))/100,Math.min(100,parseFloat(K[2]))/100,Math.min(100,parseFloat(K[3]))/100,Q);break;case"hsl":case"hsla":if(K=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(H))return $(K[4]),this.setHSL(parseFloat(K[1])/360,parseFloat(K[2])/100,parseFloat(K[3])/100,Q);break;default:T0("Color: Unknown color model "+J)}}else if(Z=/^\#([A-Fa-f\d]+)$/.exec(J)){let K=Z[1],W=K.length;if(W===3)return this.setRGB(parseInt(K.charAt(0),16)/15,parseInt(K.charAt(1),16)/15,parseInt(K.charAt(2),16)/15,Q);else if(W===6)return this.setHex(parseInt(K,16),Q);else T0("Color: Invalid hex color "+J)}else if(J&&J.length>0)return this.setColorName(J,Q);return this}setColorName(J,Q="srgb"){let $=dK[J.toLowerCase()];if($!==void 0)this.setHex($,Q);else T0("Color: Unknown color "+J);return this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(J){return this.r=J.r,this.g=J.g,this.b=J.b,this}copySRGBToLinear(J){return this.r=V9(J.r),this.g=V9(J.g),this.b=V9(J.b),this}copyLinearToSRGB(J){return this.r=I8(J.r),this.g=I8(J.g),this.b=I8(J.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(J="srgb"){return e0.workingToColorSpace(jJ.copy(this),J),Math.round(n0(jJ.r*255,0,255))*65536+Math.round(n0(jJ.g*255,0,255))*256+Math.round(n0(jJ.b*255,0,255))}getHexString(J="srgb"){return("000000"+this.getHex(J).toString(16)).slice(-6)}getHSL(J,Q=e0.workingColorSpace){e0.workingToColorSpace(jJ.copy(this),Q);let{r:$,g:Z,b:K}=jJ,W=Math.max($,Z,K),H=Math.min($,Z,K),Y,X,U=(H+W)/2;if(H===W)Y=0,X=0;else{let N=W-H;switch(X=U<=0.5?N/(W+H):N/(2-W-H),W){case $:Y=(Z-K)/N+(Z<K?6:0);break;case Z:Y=(K-$)/N+2;break;case K:Y=($-Z)/N+4;break}Y/=6}return J.h=Y,J.s=X,J.l=U,J}getRGB(J,Q=e0.workingColorSpace){return e0.workingToColorSpace(jJ.copy(this),Q),J.r=jJ.r,J.g=jJ.g,J.b=jJ.b,J}getStyle(J="srgb"){e0.workingToColorSpace(jJ.copy(this),J);let{r:Q,g:$,b:Z}=jJ;if(J!=="srgb")return`color(${J} ${Q.toFixed(3)} ${$.toFixed(3)} ${Z.toFixed(3)})`;return`rgb(${Math.round(Q*255)},${Math.round($*255)},${Math.round(Z*255)})`}offsetHSL(J,Q,$){return this.getHSL(P9),this.setHSL(P9.h+J,P9.s+Q,P9.l+$)}add(J){return this.r+=J.r,this.g+=J.g,this.b+=J.b,this}addColors(J,Q){return this.r=J.r+Q.r,this.g=J.g+Q.g,this.b=J.b+Q.b,this}addScalar(J){return this.r+=J,this.g+=J,this.b+=J,this}sub(J){return this.r=Math.max(0,this.r-J.r),this.g=Math.max(0,this.g-J.g),this.b=Math.max(0,this.b-J.b),this}multiply(J){return this.r*=J.r,this.g*=J.g,this.b*=J.b,this}multiplyScalar(J){return this.r*=J,this.g*=J,this.b*=J,this}lerp(J,Q){return this.r+=(J.r-this.r)*Q,this.g+=(J.g-this.g)*Q,this.b+=(J.b-this.b)*Q,this}lerpColors(J,Q,$){return this.r=J.r+(Q.r-J.r)*$,this.g=J.g+(Q.g-J.g)*$,this.b=J.b+(Q.b-J.b)*$,this}lerpHSL(J,Q){this.getHSL(P9),J.getHSL(R7);let $=S6(P9.h,R7.h,Q),Z=S6(P9.s,R7.s,Q),K=S6(P9.l,R7.l,Q);return this.setHSL($,Z,K),this}setFromVector3(J){return this.r=J.x,this.g=J.y,this.b=J.z,this}applyMatrix3(J){let Q=this.r,$=this.g,Z=this.b,K=J.elements;return this.r=K[0]*Q+K[3]*$+K[6]*Z,this.g=K[1]*Q+K[4]*$+K[7]*Z,this.b=K[2]*Q+K[5]*$+K[8]*Z,this}equals(J){return J.r===this.r&&J.g===this.g&&J.b===this.b}fromArray(J,Q=0){return this.r=J[Q],this.g=J[Q+1],this.b=J[Q+2],this}toArray(J=[],Q=0){return J[Q]=this.r,J[Q+1]=this.g,J[Q+2]=this.b,J}fromBufferAttribute(J,Q){return this.r=J.getX(Q),this.g=J.getY(Q),this.b=J.getZ(Q),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}var jJ=new o0;o0.NAMES=dK;class uK extends RJ{constructor(){super();if(this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new dJ,this.environmentIntensity=1,this.environmentRotation=new dJ,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u")__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(J,Q){return super.copy(J,Q),this.background=J.background!==null?J.background.clone():null,this.environment=J.environment!==null?J.environment.clone():null,this.fog=J.fog!==null?J.fog.clone():null,this.backgroundBlurriness=J.backgroundBlurriness,this.backgroundIntensity=J.backgroundIntensity,this.backgroundRotation.copy(J.backgroundRotation),this.environmentIntensity=J.environmentIntensity,this.environmentRotation.copy(J.environmentRotation),this.overrideMaterial=J.overrideMaterial!==null?J.overrideMaterial.clone():null,this.matrixAutoUpdate=J.matrixAutoUpdate,this}toJSON(J){let Q=super.toJSON(J);if(this.fog!==null)Q.object.fog=this.fog.toJSON();return Q.object.backgroundBlurriness=this.backgroundBlurriness,Q.object.backgroundIntensity=this.backgroundIntensity,Q.object.backgroundRotation=this.backgroundRotation.toArray(),Q.object.environmentIntensity=this.environmentIntensity,Q.object.environmentRotation=this.environmentRotation.toArray(),Q}}var J9=new j,R9=new j,x6=new j,M9=new j,F8=new j,D8=new j,LZ=new j,g6=new j,p6=new j,m6=new j,l6=new DJ,d6=new DJ,u6=new DJ;class sJ{constructor(J=new j,Q=new j,$=new j){this.a=J,this.b=Q,this.c=$}static getNormal(J,Q,$,Z){Z.subVectors($,Q),J9.subVectors(J,Q),Z.cross(J9);let K=Z.lengthSq();if(K>0)return Z.multiplyScalar(1/Math.sqrt(K));return Z.set(0,0,0)}static getBarycoord(J,Q,$,Z,K){J9.subVectors(Z,Q),R9.subVectors($,Q),x6.subVectors(J,Q);let W=J9.dot(J9),H=J9.dot(R9),Y=J9.dot(x6),X=R9.dot(R9),U=R9.dot(x6),N=W*X-H*H;if(N===0)return K.set(0,0,0),null;let E=1/N,G=(X*Y-H*U)*E,D=(W*U-H*Y)*E;return K.set(1-G-D,D,G)}static containsPoint(J,Q,$,Z){if(this.getBarycoord(J,Q,$,Z,M9)===null)return!1;return M9.x>=0&&M9.y>=0&&M9.x+M9.y<=1}static getInterpolation(J,Q,$,Z,K,W,H,Y){if(this.getBarycoord(J,Q,$,Z,M9)===null){if(Y.x=0,Y.y=0,"z"in Y)Y.z=0;if("w"in Y)Y.w=0;return null}return Y.setScalar(0),Y.addScaledVector(K,M9.x),Y.addScaledVector(W,M9.y),Y.addScaledVector(H,M9.z),Y}static getInterpolatedAttribute(J,Q,$,Z,K,W){return l6.setScalar(0),d6.setScalar(0),u6.setScalar(0),l6.fromBufferAttribute(J,Q),d6.fromBufferAttribute(J,$),u6.fromBufferAttribute(J,Z),W.setScalar(0),W.addScaledVector(l6,K.x),W.addScaledVector(d6,K.y),W.addScaledVector(u6,K.z),W}static isFrontFacing(J,Q,$,Z){return J9.subVectors($,Q),R9.subVectors(J,Q),J9.cross(R9).dot(Z)<0}set(J,Q,$){return this.a.copy(J),this.b.copy(Q),this.c.copy($),this}setFromPointsAndIndices(J,Q,$,Z){return this.a.copy(J[Q]),this.b.copy(J[$]),this.c.copy(J[Z]),this}setFromAttributeAndIndices(J,Q,$,Z){return this.a.fromBufferAttribute(J,Q),this.b.fromBufferAttribute(J,$),this.c.fromBufferAttribute(J,Z),this}clone(){return new this.constructor().copy(this)}copy(J){return this.a.copy(J.a),this.b.copy(J.b),this.c.copy(J.c),this}getArea(){return J9.subVectors(this.c,this.b),R9.subVectors(this.a,this.b),J9.cross(R9).length()*0.5}getMidpoint(J){return J.addVectors(this.a,this.b).add(this.c).multiplyScalar(0.3333333333333333)}getNormal(J){return sJ.getNormal(this.a,this.b,this.c,J)}getPlane(J){return J.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(J,Q){return sJ.getBarycoord(J,this.a,this.b,this.c,Q)}getInterpolation(J,Q,$,Z,K){return sJ.getInterpolation(J,this.a,this.b,this.c,Q,$,Z,K)}containsPoint(J){return sJ.containsPoint(J,this.a,this.b,this.c)}isFrontFacing(J){return sJ.isFrontFacing(this.a,this.b,this.c,J)}intersectsBox(J){return J.intersectsTriangle(this)}closestPointToPoint(J,Q){let $=this.a,Z=this.b,K=this.c,W,H;F8.subVectors(Z,$),D8.subVectors(K,$),g6.subVectors(J,$);let Y=F8.dot(g6),X=D8.dot(g6);if(Y<=0&&X<=0)return Q.copy($);p6.subVectors(J,Z);let U=F8.dot(p6),N=D8.dot(p6);if(U>=0&&N<=U)return Q.copy(Z);let E=Y*N-U*X;if(E<=0&&Y>=0&&U<=0&&Y-U>0)return W=Y/(Y-U),Q.copy($).addScaledVector(F8,W);m6.subVectors(J,K);let G=F8.dot(m6),D=D8.dot(m6);if(D>=0&&G<=D)return Q.copy(K);let R=G*X-Y*D;if(R<=0&&X>=0&&D<=0)return H=X/(X-D),Q.copy($).addScaledVector(D8,H);let k=U*D-G*N;if(k<=0&&N-U>=0&&G-D>=0)return LZ.subVectors(K,Z),H=(N-U)/(N-U+(G-D)),Q.copy(Z).addScaledVector(LZ,H);let F=1/(k+R+E);return W=R*F,H=E*F,Q.copy($).addScaledVector(F8,W).addScaledVector(D8,H)}equals(J){return J.a.equals(this.a)&&J.b.equals(this.b)&&J.c.equals(this.c)}}class Z9{constructor(J=new j(1/0,1/0,1/0),Q=new j(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=J,this.max=Q}set(J,Q){return this.min.copy(J),this.max.copy(Q),this}setFromArray(J){this.makeEmpty();for(let Q=0,$=J.length;Q<$;Q+=3)this.expandByPoint(Q9.fromArray(J,Q));return this}setFromBufferAttribute(J){this.makeEmpty();for(let Q=0,$=J.count;Q<$;Q++)this.expandByPoint(Q9.fromBufferAttribute(J,Q));return this}setFromPoints(J){this.makeEmpty();for(let Q=0,$=J.length;Q<$;Q++)this.expandByPoint(J[Q]);return this}setFromCenterAndSize(J,Q){let $=Q9.copy(Q).multiplyScalar(0.5);return this.min.copy(J).sub($),this.max.copy(J).add($),this}setFromObject(J,Q=!1){return this.makeEmpty(),this.expandByObject(J,Q)}clone(){return new this.constructor().copy(this)}copy(J){return this.min.copy(J.min),this.max.copy(J.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(J){return this.isEmpty()?J.set(0,0,0):J.addVectors(this.min,this.max).multiplyScalar(0.5)}getSize(J){return this.isEmpty()?J.set(0,0,0):J.subVectors(this.max,this.min)}expandByPoint(J){return this.min.min(J),this.max.max(J),this}expandByVector(J){return this.min.sub(J),this.max.add(J),this}expandByScalar(J){return this.min.addScalar(-J),this.max.addScalar(J),this}expandByObject(J,Q=!1){J.updateWorldMatrix(!1,!1);let $=J.geometry;if($!==void 0){let K=$.getAttribute("position");if(Q===!0&&K!==void 0&&J.isInstancedMesh!==!0&&J.isBatchedMesh!==!0)for(let W=0,H=K.count;W<H;W++){if(J.isMesh===!0)J.getVertexPosition(W,Q9);else Q9.fromBufferAttribute(K,W);Q9.applyMatrix4(J.matrixWorld),this.expandByPoint(Q9)}else{if(J.boundingBox!==void 0){if(J.boundingBox===null)J.computeBoundingBox();M7.copy(J.boundingBox)}else{if($.boundingBox===null)$.computeBoundingBox();M7.copy($.boundingBox)}M7.applyMatrix4(J.matrixWorld),this.union(M7)}}let Z=J.children;for(let K=0,W=Z.length;K<W;K++)this.expandByObject(Z[K],Q);return this}containsPoint(J){return J.x>=this.min.x&&J.x<=this.max.x&&J.y>=this.min.y&&J.y<=this.max.y&&J.z>=this.min.z&&J.z<=this.max.z}containsBox(J){return this.min.x<=J.min.x&&J.max.x<=this.max.x&&this.min.y<=J.min.y&&J.max.y<=this.max.y&&this.min.z<=J.min.z&&J.max.z<=this.max.z}getParameter(J,Q){return Q.set((J.x-this.min.x)/(this.max.x-this.min.x),(J.y-this.min.y)/(this.max.y-this.min.y),(J.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(J){return J.max.x>=this.min.x&&J.min.x<=this.max.x&&J.max.y>=this.min.y&&J.min.y<=this.max.y&&J.max.z>=this.min.z&&J.min.z<=this.max.z}intersectsSphere(J){return this.clampPoint(J.center,Q9),Q9.distanceToSquared(J.center)<=J.radius*J.radius}intersectsPlane(J){let Q,$;if(J.normal.x>0)Q=J.normal.x*this.min.x,$=J.normal.x*this.max.x;else Q=J.normal.x*this.max.x,$=J.normal.x*this.min.x;if(J.normal.y>0)Q+=J.normal.y*this.min.y,$+=J.normal.y*this.max.y;else Q+=J.normal.y*this.max.y,$+=J.normal.y*this.min.y;if(J.normal.z>0)Q+=J.normal.z*this.min.z,$+=J.normal.z*this.max.z;else Q+=J.normal.z*this.max.z,$+=J.normal.z*this.min.z;return Q<=-J.constant&&$>=-J.constant}intersectsTriangle(J){if(this.isEmpty())return!1;this.getCenter(h8),k7.subVectors(this.max,h8),O8.subVectors(J.a,h8),R8.subVectors(J.b,h8),M8.subVectors(J.c,h8),w9.subVectors(R8,O8),T9.subVectors(M8,R8),l9.subVectors(O8,M8);let Q=[0,-w9.z,w9.y,0,-T9.z,T9.y,0,-l9.z,l9.y,w9.z,0,-w9.x,T9.z,0,-T9.x,l9.z,0,-l9.x,-w9.y,w9.x,0,-T9.y,T9.x,0,-l9.y,l9.x,0];if(!c6(Q,O8,R8,M8,k7))return!1;if(Q=[1,0,0,0,1,0,0,0,1],!c6(Q,O8,R8,M8,k7))return!1;return L7.crossVectors(w9,T9),Q=[L7.x,L7.y,L7.z],c6(Q,O8,R8,M8,k7)}clampPoint(J,Q){return Q.copy(J).clamp(this.min,this.max)}distanceToPoint(J){return this.clampPoint(J,Q9).distanceTo(J)}getBoundingSphere(J){if(this.isEmpty())J.makeEmpty();else this.getCenter(J.center),J.radius=this.getSize(Q9).length()*0.5;return J}intersect(J){if(this.min.max(J.min),this.max.min(J.max),this.isEmpty())this.makeEmpty();return this}union(J){return this.min.min(J.min),this.max.max(J.max),this}applyMatrix4(J){if(this.isEmpty())return this;return k9[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(J),k9[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(J),k9[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(J),k9[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(J),k9[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(J),k9[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(J),k9[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(J),k9[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(J),this.setFromPoints(k9),this}translate(J){return this.min.add(J),this.max.add(J),this}equals(J){return J.min.equals(this.min)&&J.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(J){return this.min.fromArray(J.min),this.max.fromArray(J.max),this}}var k9=[new j,new j,new j,new j,new j,new j,new j,new j],Q9=new j,M7=new Z9,O8=new j,R8=new j,M8=new j,w9=new j,T9=new j,l9=new j,h8=new j,k7=new j,L7=new j,d9=new j;function c6(J,Q,$,Z,K){for(let W=0,H=J.length-3;W<=H;W+=3){d9.fromArray(J,W);let Y=K.x*Math.abs(d9.x)+K.y*Math.abs(d9.y)+K.z*Math.abs(d9.z),X=Q.dot(d9),U=$.dot(d9),N=Z.dot(d9);if(Math.max(-Math.max(X,U,N),Math.min(X,U,N))>Y)return!1}return!0}var kJ=new j,V7=new Y0,MH=0;class X9 extends I9{constructor(J,Q,$=!1){super();if(Array.isArray(J))throw TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:MH++}),this.name="",this.array=J,this.itemSize=Q,this.count=J!==void 0?J.length/Q:0,this.normalized=$,this.usage=35044,this.updateRanges=[],this.gpuType=1015,this.version=0,this._normalizationScale=J!==void 0?G$(J):void 0}onUploadCallback(){}set needsUpdate(J){if(J===!0)this.version++}setUsage(J){return this.usage=J,this}addUpdateRange(J,Q){this.updateRanges.push({start:J,count:Q})}clearUpdateRanges(){this.updateRanges.length=0}copy(J){return this.name=J.name,this.array=new J.array.constructor(J.array),this.itemSize=J.itemSize,this.count=J.count,this.normalized=J.normalized,this.usage=J.usage,this.gpuType=J.gpuType,this._normalizationScale=J._normalizationScale,this}copyAt(J,Q,$){J*=this.itemSize,$*=Q.itemSize;for(let Z=0,K=this.itemSize;Z<K;Z++)this.array[J+Z]=Q.array[$+Z];return this}copyArray(J){return this.array.set(J),this}applyMatrix3(J){if(this.itemSize===2)for(let Q=0,$=this.count;Q<$;Q++)V7.fromBufferAttribute(this,Q),V7.applyMatrix3(J),this.setXY(Q,V7.x,V7.y);else if(this.itemSize===3)for(let Q=0,$=this.count;Q<$;Q++)kJ.fromBufferAttribute(this,Q),kJ.applyMatrix3(J),this.setXYZ(Q,kJ.x,kJ.y,kJ.z);return this}applyMatrix4(J){for(let Q=0,$=this.count;Q<$;Q++)kJ.fromBufferAttribute(this,Q),kJ.applyMatrix4(J),this.setXYZ(Q,kJ.x,kJ.y,kJ.z);return this}applyNormalMatrix(J){for(let Q=0,$=this.count;Q<$;Q++)kJ.fromBufferAttribute(this,Q),kJ.applyNormalMatrix(J),this.setXYZ(Q,kJ.x,kJ.y,kJ.z);return this}transformDirection(J){for(let Q=0,$=this.count;Q<$;Q++)kJ.fromBufferAttribute(this,Q),kJ.transformDirection(J),this.setXYZ(Q,kJ.x,kJ.y,kJ.z);return this}set(J,Q=0){return this.array.set(J,Q),this}getComponent(J,Q){let $=this.array[J*this.itemSize+Q];if(this.normalized)$=this._denormalize($);return $}setComponent(J,Q,$){if(this.normalized)$=this._normalize($);return this.array[J*this.itemSize+Q]=$,this}getX(J){let Q=this.array[J*this.itemSize];if(this.normalized)Q=this._denormalize(Q);return Q}setX(J,Q){if(this.normalized)Q=this._normalize(Q);return this.array[J*this.itemSize]=Q,this}getY(J){let Q=this.array[J*this.itemSize+1];if(this.normalized)Q=this._denormalize(Q);return Q}setY(J,Q){if(this.normalized)Q=this._normalize(Q);return this.array[J*this.itemSize+1]=Q,this}getZ(J){let Q=this.array[J*this.itemSize+2];if(this.normalized)Q=this._denormalize(Q);return Q}setZ(J,Q){if(this.normalized)Q=this._normalize(Q);return this.array[J*this.itemSize+2]=Q,this}getW(J){let Q=this.array[J*this.itemSize+3];if(this.normalized)Q=this._denormalize(Q);return Q}setW(J,Q){if(this.normalized)Q=this._normalize(Q);return this.array[J*this.itemSize+3]=Q,this}setXY(J,Q,$){if(J*=this.itemSize,this.normalized)Q=this._normalize(Q),$=this._normalize($);return this.array[J+0]=Q,this.array[J+1]=$,this}setXYZ(J,Q,$,Z){if(J*=this.itemSize,this.normalized)Q=this._normalize(Q),$=this._normalize($),Z=this._normalize(Z);return this.array[J+0]=Q,this.array[J+1]=$,this.array[J+2]=Z,this}setXYZW(J,Q,$,Z,K){if(J*=this.itemSize,this.normalized)Q=this._normalize(Q),$=this._normalize($),Z=this._normalize(Z),K=this._normalize(K);return this.array[J+0]=Q,this.array[J+1]=$,this.array[J+2]=Z,this.array[J+3]=K,this}onUpload(J){return this.onUploadCallback=J,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let J={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return J.name=this.name,J.usage=this.usage,J.gpuType=this.gpuType,J}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(J){let Q=this._normalizationScale;return Q!==void 0?Math.max(J/Q,-1):HH(J,this.array)}_normalize(J){let Q=this._normalizationScale;return Q!==void 0?Math.round(J*Q):YH(J,this.array)}}class K6 extends X9{constructor(J,Q,$){super(new Uint16Array(J),Q,$)}}class W6 extends X9{constructor(J,Q,$){super(new Uint32Array(J),Q,$)}}class HJ extends X9{constructor(J,Q,$){super(new Float32Array(J),Q,$)}}var kH=new Z9,b8=new j,n6=new j;class h9{constructor(J=new j,Q=-1){this.isSphere=!0,this.center=J,this.radius=Q}set(J,Q){return this.center.copy(J),this.radius=Q,this}setFromPoints(J,Q){let $=this.center;if(Q!==void 0)$.copy(Q);else kH.setFromPoints(J).getCenter($);let Z=0;for(let K=0,W=J.length;K<W;K++)Z=Math.max(Z,$.distanceToSquared(J[K]));return this.radius=Math.sqrt(Z),this}copy(J){return this.center.copy(J.center),this.radius=J.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(J){return J.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(J){return J.distanceTo(this.center)-this.radius}intersectsSphere(J){let Q=this.radius+J.radius;return J.center.distanceToSquared(this.center)<=Q*Q}intersectsBox(J){return J.intersectsSphere(this)}intersectsPlane(J){return Math.abs(J.distanceToPoint(this.center))<=this.radius}clampPoint(J,Q){let $=this.center.distanceToSquared(J);if(Q.copy(J),$>this.radius*this.radius)Q.sub(this.center).normalize(),Q.multiplyScalar(this.radius).add(this.center);return Q}getBoundingBox(J){if(this.isEmpty())return J.makeEmpty(),J;return J.set(this.center,this.center),J.expandByScalar(this.radius),J}applyMatrix4(J){return this.center.applyMatrix4(J),this.radius=this.radius*J.getMaxScaleOnAxis(),this}translate(J){return this.center.add(J),this}expandByPoint(J){if(this.isEmpty())return this.center.copy(J),this.radius=0,this;b8.subVectors(J,this.center);let Q=b8.lengthSq();if(Q>this.radius*this.radius){let $=Math.sqrt(Q),Z=($-this.radius)*0.5;this.center.addScaledVector(b8,Z/$),this.radius+=Z}return this}union(J){if(J.isEmpty())return this;if(this.isEmpty())return this.copy(J),this;if(this.center.equals(J.center)===!0)this.radius=Math.max(this.radius,J.radius);else n6.subVectors(J.center,this.center).setLength(J.radius),this.expandByPoint(b8.copy(J.center).add(n6)),this.expandByPoint(b8.copy(J.center).sub(n6));return this}equals(J){return J.center.equals(this.center)&&J.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(J){return this.radius=J.radius,this.center.fromArray(J.center),this}}var LH=0,cJ=new JJ,s6=new RJ,k8=new j,lJ=new Z9,x8=new Z9,_J=new j;class vJ extends I9{constructor(){super();this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:LH++}),this.uuid=j8(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(J){if(Array.isArray(J))this.index=new((ZH(J))?W6:K6)(J,1);else this.index=J;return this}setIndirect(J,Q=0){return this.indirect=J,this.indirectOffset=Q,this}getIndirect(){return this.indirect}getAttribute(J){return this.attributes[J]}setAttribute(J,Q){return this.attributes[J]=Q,this}deleteAttribute(J){return delete this.attributes[J],this}hasAttribute(J){return this.attributes[J]!==void 0}addGroup(J,Q,$=0){this.groups.push({start:J,count:Q,materialIndex:$})}clearGroups(){this.groups=[]}setDrawRange(J,Q){this.drawRange.start=J,this.drawRange.count=Q}applyMatrix4(J){let Q=this.attributes.position;if(Q!==void 0)Q.applyMatrix4(J),Q.needsUpdate=!0;let $=this.attributes.normal;if($!==void 0){let K=new m0().getNormalMatrix(J);$.applyNormalMatrix(K),$.needsUpdate=!0}let Z=this.attributes.tangent;if(Z!==void 0)Z.transformDirection(J),Z.needsUpdate=!0;if(this.boundingBox!==null)this.computeBoundingBox();if(this.boundingSphere!==null)this.computeBoundingSphere();return this._transformed=!0,this}applyQuaternion(J){return cJ.makeRotationFromQuaternion(J),this.applyMatrix4(cJ),this}rotateX(J){return cJ.makeRotationX(J),this.applyMatrix4(cJ),this}rotateY(J){return cJ.makeRotationY(J),this.applyMatrix4(cJ),this}rotateZ(J){return cJ.makeRotationZ(J),this.applyMatrix4(cJ),this}translate(J,Q,$){return cJ.makeTranslation(J,Q,$),this.applyMatrix4(cJ),this}scale(J,Q,$){return cJ.makeScale(J,Q,$),this.applyMatrix4(cJ),this}lookAt(J){return s6.lookAt(J),s6.updateMatrix(),this.applyMatrix4(s6.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(k8).negate(),this.translate(k8.x,k8.y,k8.z),this}setFromPoints(J){let Q=this.getAttribute("position");if(Q===void 0){let $=[];for(let Z=0,K=J.length;Z<K;Z++){let W=J[Z];$.push(W.x,W.y,W.z||0)}this.setAttribute("position",new HJ($,3))}else{let $=Math.min(J.length,Q.count);for(let Z=0;Z<$;Z++){let K=J[Z];Q.setXYZ(Z,K.x,K.y,K.z||0)}if(J.length>Q.count)T0("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.");Q.needsUpdate=!0}return this}computeBoundingBox(){if(this.boundingBox===null)this.boundingBox=new Z9;let J=this.attributes.position,Q=this.morphAttributes.position;if(J&&J.isGLBufferAttribute){g0("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new j(-1/0,-1/0,-1/0),new j(1/0,1/0,1/0));return}if(J!==void 0){if(this.boundingBox.setFromBufferAttribute(J),Q)for(let $=0,Z=Q.length;$<Z;$++){let K=Q[$];if(lJ.setFromBufferAttribute(K),this.morphTargetsRelative)_J.addVectors(this.boundingBox.min,lJ.min),this.boundingBox.expandByPoint(_J),_J.addVectors(this.boundingBox.max,lJ.max),this.boundingBox.expandByPoint(_J);else this.boundingBox.expandByPoint(lJ.min),this.boundingBox.expandByPoint(lJ.max)}}else this.boundingBox.makeEmpty();if(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))g0('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){if(this.boundingSphere===null)this.boundingSphere=new h9;let J=this.attributes.position,Q=this.morphAttributes.position;if(J&&J.isGLBufferAttribute){g0("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new j,1/0);return}if(J){let $=this.boundingSphere.center;if(lJ.setFromBufferAttribute(J),Q)for(let K=0,W=Q.length;K<W;K++){let H=Q[K];if(x8.setFromBufferAttribute(H),this.morphTargetsRelative)_J.addVectors(lJ.min,x8.min),lJ.expandByPoint(_J),_J.addVectors(lJ.max,x8.max),lJ.expandByPoint(_J);else lJ.expandByPoint(x8.min),lJ.expandByPoint(x8.max)}lJ.getCenter($);let Z=0;for(let K=0,W=J.count;K<W;K++)_J.fromBufferAttribute(J,K),Z=Math.max(Z,$.distanceToSquared(_J));if(Q)for(let K=0,W=Q.length;K<W;K++){let H=Q[K],Y=this.morphTargetsRelative;for(let X=0,U=H.count;X<U;X++){if(_J.fromBufferAttribute(H,X),Y)k8.fromBufferAttribute(J,X),_J.add(k8);Z=Math.max(Z,$.distanceToSquared(_J))}}if(this.boundingSphere.radius=Math.sqrt(Z),isNaN(this.boundingSphere.radius))g0('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let J=this.index,Q=this.attributes;if(J===null||Q.position===void 0||Q.normal===void 0||Q.uv===void 0){g0("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let{position:$,normal:Z,uv:K}=Q,W=this.getAttribute("tangent");if(W===void 0||W.count!==$.count)W=new X9(new Float32Array(4*$.count),4),this.setAttribute("tangent",W);let H=[],Y=[],X=new Uint8Array($.count);for(let I=0;I<$.count;I++)H[I]=new j,Y[I]=new j;let U=new j,N=new j,E=new j,G=new Y0,D=new Y0,R=new Y0,k=new j,F=new j;function q(I,P,f){X[I]=X[P]=X[f]=1,U.fromBufferAttribute($,I),N.fromBufferAttribute($,P),E.fromBufferAttribute($,f),G.fromBufferAttribute(K,I),D.fromBufferAttribute(K,P),R.fromBufferAttribute(K,f),N.sub(U),E.sub(U),D.sub(G),R.sub(G);let S=1/(D.x*R.y-R.x*D.y);if(!isFinite(S))return;k.copy(N).multiplyScalar(R.y).addScaledVector(E,-D.y).multiplyScalar(S),F.copy(E).multiplyScalar(D.x).addScaledVector(N,-R.x).multiplyScalar(S),H[I].add(k),H[P].add(k),H[f].add(k),Y[I].add(F),Y[P].add(F),Y[f].add(F)}let z=this.groups;if(z.length===0)z=[{start:0,count:J.count}];for(let I=0,P=z.length;I<P;++I){let f=z[I],S=f.start,p=f.count;for(let a=S,w=S+p;a<w;a+=3)q(J.getX(a+0),J.getX(a+1),J.getX(a+2))}let B=new j,V=new j,_=new j,C=new j;function O(I){_.fromBufferAttribute(Z,I),C.copy(_);let P=H[I];B.copy(P),B.sub(_.multiplyScalar(_.dot(P))).normalize(),V.crossVectors(C,P);let S=V.dot(Y[I])<0?-1:1;W.setXYZW(I,B.x,B.y,B.z,S)}for(let I=0,P=$.count;I<P;++I)if(X[I])O(I);this._transformed=!0}computeVertexNormals(){let J=this.index,Q=this.getAttribute("position");if(Q!==void 0){let $=this.getAttribute("normal");if($===void 0||$.count!==Q.count)$=new X9(new Float32Array(Q.count*3),3),this.setAttribute("normal",$);else for(let E=0,G=$.count;E<G;E++)$.setXYZ(E,0,0,0);let Z=new j,K=new j,W=new j,H=new j,Y=new j,X=new j,U=new j,N=new j;if(J)for(let E=0,G=J.count;E<G;E+=3){let D=J.getX(E+0),R=J.getX(E+1),k=J.getX(E+2);Z.fromBufferAttribute(Q,D),K.fromBufferAttribute(Q,R),W.fromBufferAttribute(Q,k),U.subVectors(W,K),N.subVectors(Z,K),U.cross(N),H.fromBufferAttribute($,D),Y.fromBufferAttribute($,R),X.fromBufferAttribute($,k),H.add(U),Y.add(U),X.add(U),$.setXYZ(D,H.x,H.y,H.z),$.setXYZ(R,Y.x,Y.y,Y.z),$.setXYZ(k,X.x,X.y,X.z)}else for(let E=0,G=Q.count;E<G;E+=3)Z.fromBufferAttribute(Q,E+0),K.fromBufferAttribute(Q,E+1),W.fromBufferAttribute(Q,E+2),U.subVectors(W,K),N.subVectors(Z,K),U.cross(N),$.setXYZ(E+0,U.x,U.y,U.z),$.setXYZ(E+1,U.x,U.y,U.z),$.setXYZ(E+2,U.x,U.y,U.z);this.normalizeNormals(),$.needsUpdate=!0}}normalizeNormals(){let J=this.attributes.normal;for(let Q=0,$=J.count;Q<$;Q++)_J.fromBufferAttribute(J,Q),_J.normalize(),J.setXYZ(Q,_J.x,_J.y,_J.z)}toNonIndexed(){function J(H,Y){let{array:X,itemSize:U,normalized:N}=H,E=new X.constructor(Y.length*U),G=0,D=0;for(let R=0,k=Y.length;R<k;R++){if(H.isInterleavedBufferAttribute)G=Y[R]*H.data.stride+H.offset;else G=Y[R]*U;for(let F=0;F<U;F++)E[D++]=X[G++]}return new X9(E,U,N)}if(this.index===null)return T0("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let Q=new vJ,$=this.index.array,Z=this.attributes;for(let H in Z){let Y=Z[H],X=J(Y,$);Q.setAttribute(H,X)}let K=this.morphAttributes;for(let H in K){let Y=[],X=K[H];for(let U=0,N=X.length;U<N;U++){let E=X[U],G=J(E,$);Y.push(G)}Q.morphAttributes[H]=Y}Q.morphTargetsRelative=this.morphTargetsRelative;let W=this.groups;for(let H=0,Y=W.length;H<Y;H++){let X=W[H];Q.addGroup(X.start,X.count,X.materialIndex)}return Q}toJSON(){let J={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(J.uuid=this.uuid,J.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,J.name=this.name,Object.keys(this.userData).length>0)J.userData=this.userData;if(this.parameters!==void 0&&this._transformed!==!0){let Y=this.parameters;for(let X in Y)if(Y[X]!==void 0)J[X]=Y[X];return J}J.data={attributes:{}};let Q=this.index;if(Q!==null)J.data.index={type:Q.array.constructor.name,array:Array.prototype.slice.call(Q.array)};let $=this.attributes;for(let Y in $){let X=$[Y];J.data.attributes[Y]=X.toJSON(J.data)}let Z={},K=!1;for(let Y in this.morphAttributes){let X=this.morphAttributes[Y],U=[];for(let N=0,E=X.length;N<E;N++){let G=X[N];U.push(G.toJSON(J.data))}if(U.length>0)Z[Y]=U,K=!0}if(K)J.data.morphAttributes=Z,J.data.morphTargetsRelative=this.morphTargetsRelative;let W=this.groups;if(W.length>0)J.data.groups=JSON.parse(JSON.stringify(W));let H=this.boundingSphere;if(H!==null)J.data.boundingSphere=H.toJSON();return J}clone(){return new this.constructor().copy(this)}copy(J){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let Q={};this.name=J.name;let $=J.index;if($!==null)this.setIndex($.clone());let Z=J.attributes;for(let X in Z){let U=Z[X];this.setAttribute(X,U.clone(Q))}let K=J.morphAttributes;for(let X in K){let U=[],N=K[X];for(let E=0,G=N.length;E<G;E++)U.push(N[E].clone(Q));this.morphAttributes[X]=U}this.morphTargetsRelative=J.morphTargetsRelative;let W=J.groups;for(let X=0,U=W.length;X<U;X++){let N=W[X];this.addGroup(N.start,N.count,N.materialIndex)}let H=J.boundingBox;if(H!==null)this.boundingBox=H.clone();let Y=J.boundingSphere;if(Y!==null)this.boundingSphere=Y.clone();return this.drawRange.start=J.drawRange.start,this.drawRange.count=J.drawRange.count,this.userData=J.userData,this._transformed=J._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}}var i6=new j,VH=new j,BH=new m0;class H9{constructor(J=new j(1,0,0),Q=0){this.isPlane=!0,this.normal=J,this.constant=Q}set(J,Q){return this.normal.copy(J),this.constant=Q,this}setComponents(J,Q,$,Z){return this.normal.set(J,Q,$),this.constant=Z,this}setFromNormalAndCoplanarPoint(J,Q){return this.normal.copy(J),this.constant=-Q.dot(this.normal),this}setFromCoplanarPoints(J,Q,$){let Z=i6.subVectors($,Q).cross(VH.subVectors(J,Q)).normalize();return this.setFromNormalAndCoplanarPoint(Z,J),this}copy(J){return this.normal.copy(J.normal),this.constant=J.constant,this}normalize(){let J=1/this.normal.length();return this.normal.multiplyScalar(J),this.constant*=J,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(J){return this.normal.dot(J)+this.constant}distanceToSphere(J){return this.distanceToPoint(J.center)-J.radius}projectPoint(J,Q){return Q.copy(J).addScaledVector(this.normal,-this.distanceToPoint(J))}intersectLine(J,Q,$=!0){let Z=J.delta(i6),K=this.normal.dot(Z);if(K===0){if(this.distanceToPoint(J.start)===0)return Q.copy(J.start);return null}let W=-(J.start.dot(this.normal)+this.constant)/K;if($===!0&&(W<0||W>1))return null;return Q.copy(J.start).addScaledVector(Z,W)}intersectsLine(J){let Q=this.distanceToPoint(J.start),$=this.distanceToPoint(J.end);return Q<0&&$>0||$<0&&Q>0}intersectsBox(J){return J.intersectsPlane(this)}intersectsSphere(J){return J.intersectsPlane(this)}coplanarPoint(J){return J.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(J,Q){let $=Q||BH.getNormalMatrix(J),Z=this.coplanarPoint(i6).applyMatrix4(J),K=this.normal.applyMatrix3($).normalize();return this.constant=-Z.dot(K),this}translate(J){return this.constant-=J.dot(this.normal),this}equals(J){return J.normal.equals(this.normal)&&J.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(J){return this.normal.fromArray(J.normal),this.constant=J.constant,this}}var zH=0;class b9 extends I9{constructor(){super();this.isMaterial=!0,Object.defineProperty(this,"id",{value:zH++}),this.uuid=j8(),this.name="",this.type="Material",this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new o0(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=7680,this.stencilZFail=7680,this.stencilZPass=7680,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(J){if(this._alphaTest>0!==J>0)this.version++;this._alphaTest=J}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(J){if(J===void 0)return;for(let Q in J){let $=J[Q];if($===void 0){T0(`Material: parameter '${Q}' has value of undefined.`);continue}let Z=this[Q];if(Z===void 0){T0(`Material: '${Q}' is not a property of THREE.${this.type}.`);continue}if(Z&&Z.isColor)Z.set($);else if(Z&&Z.isVector2&&($&&$.isVector2)||Z&&Z.isEuler&&($&&$.isEuler)||Z&&Z.isVector3&&($&&$.isVector3))Z.copy($);else this[Q]=$}}toJSON(J){let Q=J===void 0||typeof J==="string";if(Q)J={textures:{},images:{}};let $={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};if($.uuid=this.uuid,$.type=this.type,$.blending=this.blending,$.side=this.side,$.shadowSide=this.shadowSide,$.vertexColors=this.vertexColors,$.opacity=this.opacity,$.transparent=this.transparent,$.blendSrc=this.blendSrc,$.blendDst=this.blendDst,$.blendEquation=this.blendEquation,$.blendSrcAlpha=this.blendSrcAlpha,$.blendDstAlpha=this.blendDstAlpha,$.blendEquationAlpha=this.blendEquationAlpha,$.blendColor=this.blendColor.getHex(),$.blendAlpha=this.blendAlpha,$.depthFunc=this.depthFunc,$.depthTest=this.depthTest,$.depthWrite=this.depthWrite,$.colorWrite=this.colorWrite,$.clipIntersection=this.clipIntersection,$.clipShadows=this.clipShadows,$.stencilWriteMask=this.stencilWriteMask,$.stencilFunc=this.stencilFunc,$.stencilRef=this.stencilRef,$.stencilFuncMask=this.stencilFuncMask,$.stencilFail=this.stencilFail,$.stencilZFail=this.stencilZFail,$.stencilZPass=this.stencilZPass,$.stencilWrite=this.stencilWrite,$.polygonOffset=this.polygonOffset,$.polygonOffsetFactor=this.polygonOffsetFactor,$.polygonOffsetUnits=this.polygonOffsetUnits,$.dithering=this.dithering,$.alphaTest=this.alphaTest,$.alphaHash=this.alphaHash,$.alphaToCoverage=this.alphaToCoverage,$.premultipliedAlpha=this.premultipliedAlpha,$.forceSinglePass=this.forceSinglePass,$.allowOverride=this.allowOverride,$.visible=this.visible,$.toneMapped=this.toneMapped,$.name=this.name,this.color&&this.color.isColor)$.color=this.color.getHex();if(this.roughness!==void 0)$.roughness=this.roughness;if(this.metalness!==void 0)$.metalness=this.metalness;if(this.sheen!==void 0)$.sheen=this.sheen;if(this.sheenColor&&this.sheenColor.isColor)$.sheenColor=this.sheenColor.getHex();if(this.sheenRoughness!==void 0)$.sheenRoughness=this.sheenRoughness;if(this.emissive&&this.emissive.isColor)$.emissive=this.emissive.getHex();if(this.emissiveIntensity!==void 0)$.emissiveIntensity=this.emissiveIntensity;if(this.specular&&this.specular.isColor)$.specular=this.specular.getHex();if(this.specularIntensity!==void 0)$.specularIntensity=this.specularIntensity;if(this.specularColor&&this.specularColor.isColor)$.specularColor=this.specularColor.getHex();if(this.shininess!==void 0)$.shininess=this.shininess;if(this.clearcoat!==void 0)$.clearcoat=this.clearcoat;if(this.clearcoatRoughness!==void 0)$.clearcoatRoughness=this.clearcoatRoughness;if(this.diffuseRoughness!==void 0)$.diffuseRoughness=this.diffuseRoughness;if(this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture)$.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(J).uuid;if(this.clearcoatMap&&this.clearcoatMap.isTexture)$.clearcoatMap=this.clearcoatMap.toJSON(J).uuid;if(this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture)$.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(J).uuid;if(this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture)$.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(J).uuid,$.clearcoatNormalScale=this.clearcoatNormalScale.toArray();if(this.sheenColorMap&&this.sheenColorMap.isTexture)$.sheenColorMap=this.sheenColorMap.toJSON(J).uuid;if(this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture)$.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(J).uuid;if(this.dispersion!==void 0)$.dispersion=this.dispersion;if(this.retroreflectivity!==void 0)$.retroreflectivity=this.retroreflectivity;if(this.iridescence!==void 0)$.iridescence=this.iridescence;if(this.iridescenceIOR!==void 0)$.iridescenceIOR=this.iridescenceIOR;if(this.iridescenceThicknessMinimum!==void 0)$.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum;if(this.iridescenceThicknessMaximum!==void 0)$.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum;if(this.iridescenceMap&&this.iridescenceMap.isTexture)$.iridescenceMap=this.iridescenceMap.toJSON(J).uuid;if(this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture)$.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(J).uuid;if(this.anisotropy!==void 0)$.anisotropy=this.anisotropy;if(this.anisotropyRotation!==void 0)$.anisotropyRotation=this.anisotropyRotation;if(this.anisotropyMap&&this.anisotropyMap.isTexture)$.anisotropyMap=this.anisotropyMap.toJSON(J).uuid;if(this.map&&this.map.isTexture)$.map=this.map.toJSON(J).uuid;if(this.matcap&&this.matcap.isTexture)$.matcap=this.matcap.toJSON(J).uuid;if(this.alphaMap&&this.alphaMap.isTexture)$.alphaMap=this.alphaMap.toJSON(J).uuid;if(this.lightMap&&this.lightMap.isTexture)$.lightMap=this.lightMap.toJSON(J).uuid,$.lightMapIntensity=this.lightMapIntensity;if(this.aoMap&&this.aoMap.isTexture)$.aoMap=this.aoMap.toJSON(J).uuid,$.aoMapIntensity=this.aoMapIntensity;if(this.bumpMap&&this.bumpMap.isTexture)$.bumpMap=this.bumpMap.toJSON(J).uuid,$.bumpScale=this.bumpScale;if(this.normalMap&&this.normalMap.isTexture)$.normalMap=this.normalMap.toJSON(J).uuid,$.normalMapType=this.normalMapType,$.normalScale=this.normalScale.toArray();if(this.displacementMap&&this.displacementMap.isTexture)$.displacementMap=this.displacementMap.toJSON(J).uuid,$.displacementScale=this.displacementScale,$.displacementBias=this.displacementBias;if(this.roughnessMap&&this.roughnessMap.isTexture)$.roughnessMap=this.roughnessMap.toJSON(J).uuid;if(this.metalnessMap&&this.metalnessMap.isTexture)$.metalnessMap=this.metalnessMap.toJSON(J).uuid;if(this.emissiveMap&&this.emissiveMap.isTexture)$.emissiveMap=this.emissiveMap.toJSON(J).uuid;if(this.specularMap&&this.specularMap.isTexture)$.specularMap=this.specularMap.toJSON(J).uuid;if(this.specularIntensityMap&&this.specularIntensityMap.isTexture)$.specularIntensityMap=this.specularIntensityMap.toJSON(J).uuid;if(this.specularColorMap&&this.specularColorMap.isTexture)$.specularColorMap=this.specularColorMap.toJSON(J).uuid;if(this.envMap&&this.envMap.isTexture){if($.envMap=this.envMap.toJSON(J).uuid,this.combine!==void 0)$.combine=this.combine}if(this.envMapRotation!==void 0)$.envMapRotation=this.envMapRotation.toArray();if(this.envMapIntensity!==void 0)$.envMapIntensity=this.envMapIntensity;if(this.reflectivity!==void 0)$.reflectivity=this.reflectivity;if(this.refractionRatio!==void 0)$.refractionRatio=this.refractionRatio;if(this.gradientMap&&this.gradientMap.isTexture)$.gradientMap=this.gradientMap.toJSON(J).uuid;if(this.transmission!==void 0)$.transmission=this.transmission;if(this.transmissionMap&&this.transmissionMap.isTexture)$.transmissionMap=this.transmissionMap.toJSON(J).uuid;if(this.thickness!==void 0)$.thickness=this.thickness;if(this.thicknessMap&&this.thicknessMap.isTexture)$.thicknessMap=this.thicknessMap.toJSON(J).uuid;if(this.attenuationDistance!==void 0)$.attenuationDistance=this.attenuationDistance;if(this.attenuationColor!==void 0)$.attenuationColor=this.attenuationColor.getHex();if(this.size!==void 0)$.size=this.size;if(this.sizeAttenuation!==void 0)$.sizeAttenuation=this.sizeAttenuation;if(Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0)$.clippingPlanes=this.clippingPlanes.map((K)=>K.toJSON());if(this.rotation!==void 0)$.rotation=this.rotation;if(this.depthPacking!==void 0)$.depthPacking=this.depthPacking;if(this.linewidth!==void 0)$.linewidth=this.linewidth;if(this.linecap!==void 0)$.linecap=this.linecap;if(this.linejoin!==void 0)$.linejoin=this.linejoin;if(this.dashSize!==void 0)$.dashSize=this.dashSize;if(this.gapSize!==void 0)$.gapSize=this.gapSize;if(this.scale!==void 0)$.scale=this.scale;if(this.wireframe!==void 0)$.wireframe=this.wireframe;if(this.wireframeLinewidth!==void 0)$.wireframeLinewidth=this.wireframeLinewidth;if(this.wireframeLinecap!==void 0)$.wireframeLinecap=this.wireframeLinecap;if(this.wireframeLinejoin!==void 0)$.wireframeLinejoin=this.wireframeLinejoin;if(this.flatShading!==void 0)$.flatShading=this.flatShading;if(this.fog!==void 0)$.fog=this.fog;if(Object.keys(this.userData).length>0)$.userData=this.userData;function Z(K){let W=[];for(let H in K){let Y=K[H];delete Y.metadata,W.push(Y)}return W}if(Q){let K=Z(J.textures),W=Z(J.images);if(K.length>0)$.textures=K;if(W.length>0)$.images=W}return $}fromJSON(J,Q){if(J.uuid!==void 0)this.uuid=J.uuid;if(J.name!==void 0)this.name=J.name;if(J.color!==void 0&&this.color!==void 0)this.color.setHex(J.color);if(J.roughness!==void 0)this.roughness=J.roughness;if(J.metalness!==void 0)this.metalness=J.metalness;if(J.sheen!==void 0)this.sheen=J.sheen;if(J.sheenColor!==void 0)this.sheenColor=new o0().setHex(J.sheenColor);if(J.sheenRoughness!==void 0)this.sheenRoughness=J.sheenRoughness;if(J.emissive!==void 0&&this.emissive!==void 0)this.emissive.setHex(J.emissive);if(J.specular!==void 0&&this.specular!==void 0)this.specular.setHex(J.specular);if(J.specularIntensity!==void 0)this.specularIntensity=J.specularIntensity;if(J.specularColor!==void 0&&this.specularColor!==void 0)this.specularColor.setHex(J.specularColor);if(J.shininess!==void 0)this.shininess=J.shininess;if(J.clearcoat!==void 0)this.clearcoat=J.clearcoat;if(J.clearcoatRoughness!==void 0)this.clearcoatRoughness=J.clearcoatRoughness;if(J.diffuseRoughness!==void 0)this.diffuseRoughness=J.diffuseRoughness;if(J.dispersion!==void 0)this.dispersion=J.dispersion;if(J.retroreflectivity!==void 0)this.retroreflectivity=J.retroreflectivity;if(J.iridescence!==void 0)this.iridescence=J.iridescence;if(J.iridescenceIOR!==void 0)this.iridescenceIOR=J.iridescenceIOR;if(J.iridescenceThicknessMinimum!==void 0)this.iridescenceThicknessMinimum=J.iridescenceThicknessMinimum;if(J.iridescenceThicknessMaximum!==void 0)this.iridescenceThicknessMaximum=J.iridescenceThicknessMaximum;if(J.iridescenceThicknessRange!==void 0)this.iridescenceThicknessMinimum=J.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=J.iridescenceThicknessRange[1];if(J.transmission!==void 0)this.transmission=J.transmission;if(J.thickness!==void 0)this.thickness=J.thickness;if(J.attenuationDistance!==void 0)this.attenuationDistance=J.attenuationDistance;if(J.attenuationColor!==void 0&&this.attenuationColor!==void 0)this.attenuationColor.setHex(J.attenuationColor);if(J.anisotropy!==void 0)this.anisotropy=J.anisotropy;if(J.anisotropyRotation!==void 0)this.anisotropyRotation=J.anisotropyRotation;if(J.fog!==void 0)this.fog=J.fog;if(J.flatShading!==void 0)this.flatShading=J.flatShading;if(J.blending!==void 0)this.blending=J.blending;if(J.combine!==void 0)this.combine=J.combine;if(J.side!==void 0)this.side=J.side;if(J.shadowSide!==void 0)this.shadowSide=J.shadowSide;if(J.opacity!==void 0)this.opacity=J.opacity;if(J.transparent!==void 0)this.transparent=J.transparent;if(J.alphaTest!==void 0)this.alphaTest=J.alphaTest;if(J.alphaHash!==void 0)this.alphaHash=J.alphaHash;if(J.depthFunc!==void 0)this.depthFunc=J.depthFunc;if(J.depthTest!==void 0)this.depthTest=J.depthTest;if(J.depthWrite!==void 0)this.depthWrite=J.depthWrite;if(J.colorWrite!==void 0)this.colorWrite=J.colorWrite;if(J.clippingPlanes!==void 0)this.clippingPlanes=J.clippingPlanes.map(($)=>new H9().fromJSON($));if(J.clipIntersection!==void 0)this.clipIntersection=J.clipIntersection;if(J.clipShadows!==void 0)this.clipShadows=J.clipShadows;if(J.depthPacking!==void 0)this.depthPacking=J.depthPacking;if(J.blendSrc!==void 0)this.blendSrc=J.blendSrc;if(J.blendDst!==void 0)this.blendDst=J.blendDst;if(J.blendEquation!==void 0)this.blendEquation=J.blendEquation;if(J.blendSrcAlpha!==void 0)this.blendSrcAlpha=J.blendSrcAlpha;if(J.blendDstAlpha!==void 0)this.blendDstAlpha=J.blendDstAlpha;if(J.blendEquationAlpha!==void 0)this.blendEquationAlpha=J.blendEquationAlpha;if(J.blendColor!==void 0&&this.blendColor!==void 0)this.blendColor.setHex(J.blendColor);if(J.blendAlpha!==void 0)this.blendAlpha=J.blendAlpha;if(J.stencilWriteMask!==void 0)this.stencilWriteMask=J.stencilWriteMask;if(J.stencilFunc!==void 0)this.stencilFunc=J.stencilFunc;if(J.stencilRef!==void 0)this.stencilRef=J.stencilRef;if(J.stencilFuncMask!==void 0)this.stencilFuncMask=J.stencilFuncMask;if(J.stencilFail!==void 0)this.stencilFail=J.stencilFail;if(J.stencilZFail!==void 0)this.stencilZFail=J.stencilZFail;if(J.stencilZPass!==void 0)this.stencilZPass=J.stencilZPass;if(J.stencilWrite!==void 0)this.stencilWrite=J.stencilWrite;if(J.wireframe!==void 0)this.wireframe=J.wireframe;if(J.wireframeLinewidth!==void 0)this.wireframeLinewidth=J.wireframeLinewidth;if(J.wireframeLinecap!==void 0)this.wireframeLinecap=J.wireframeLinecap;if(J.wireframeLinejoin!==void 0)this.wireframeLinejoin=J.wireframeLinejoin;if(J.rotation!==void 0)this.rotation=J.rotation;if(J.linewidth!==void 0)this.linewidth=J.linewidth;if(J.linecap!==void 0)this.linecap=J.linecap;if(J.linejoin!==void 0)this.linejoin=J.linejoin;if(J.dashSize!==void 0)this.dashSize=J.dashSize;if(J.gapSize!==void 0)this.gapSize=J.gapSize;if(J.scale!==void 0)this.scale=J.scale;if(J.polygonOffset!==void 0)this.polygonOffset=J.polygonOffset;if(J.polygonOffsetFactor!==void 0)this.polygonOffsetFactor=J.polygonOffsetFactor;if(J.polygonOffsetUnits!==void 0)this.polygonOffsetUnits=J.polygonOffsetUnits;if(J.dithering!==void 0)this.dithering=J.dithering;if(J.alphaToCoverage!==void 0)this.alphaToCoverage=J.alphaToCoverage;if(J.premultipliedAlpha!==void 0)this.premultipliedAlpha=J.premultipliedAlpha;if(J.forceSinglePass!==void 0)this.forceSinglePass=J.forceSinglePass;if(J.allowOverride!==void 0)this.allowOverride=J.allowOverride;if(J.visible!==void 0)this.visible=J.visible;if(J.toneMapped!==void 0)this.toneMapped=J.toneMapped;if(J.userData!==void 0)this.userData=J.userData;if(J.vertexColors!==void 0)if(typeof J.vertexColors==="number")this.vertexColors=J.vertexColors>0;else this.vertexColors=J.vertexColors;if(J.size!==void 0)this.size=J.size;if(J.sizeAttenuation!==void 0)this.sizeAttenuation=J.sizeAttenuation;if(J.map!==void 0)this.map=Q[J.map]||null;if(J.matcap!==void 0)this.matcap=Q[J.matcap]||null;if(J.alphaMap!==void 0)this.alphaMap=Q[J.alphaMap]||null;if(J.bumpMap!==void 0)this.bumpMap=Q[J.bumpMap]||null;if(J.bumpScale!==void 0)this.bumpScale=J.bumpScale;if(J.normalMap!==void 0)this.normalMap=Q[J.normalMap]||null;if(J.normalMapType!==void 0)this.normalMapType=J.normalMapType;if(J.normalScale!==void 0){let $=J.normalScale;if(Array.isArray($)===!1)$=[$,$];this.normalScale=new Y0().fromArray($)}if(J.displacementMap!==void 0)this.displacementMap=Q[J.displacementMap]||null;if(J.displacementScale!==void 0)this.displacementScale=J.displacementScale;if(J.displacementBias!==void 0)this.displacementBias=J.displacementBias;if(J.roughnessMap!==void 0)this.roughnessMap=Q[J.roughnessMap]||null;if(J.metalnessMap!==void 0)this.metalnessMap=Q[J.metalnessMap]||null;if(J.emissiveMap!==void 0)this.emissiveMap=Q[J.emissiveMap]||null;if(J.emissiveIntensity!==void 0)this.emissiveIntensity=J.emissiveIntensity;if(J.specularMap!==void 0)this.specularMap=Q[J.specularMap]||null;if(J.specularIntensityMap!==void 0)this.specularIntensityMap=Q[J.specularIntensityMap]||null;if(J.specularColorMap!==void 0)this.specularColorMap=Q[J.specularColorMap]||null;if(J.envMap!==void 0)this.envMap=Q[J.envMap]||null;if(J.envMapRotation!==void 0)this.envMapRotation.fromArray(J.envMapRotation);if(J.envMapIntensity!==void 0)this.envMapIntensity=J.envMapIntensity;if(J.reflectivity!==void 0)this.reflectivity=J.reflectivity;if(J.refractionRatio!==void 0)this.refractionRatio=J.refractionRatio;if(J.lightMap!==void 0)this.lightMap=Q[J.lightMap]||null;if(J.lightMapIntensity!==void 0)this.lightMapIntensity=J.lightMapIntensity;if(J.aoMap!==void 0)this.aoMap=Q[J.aoMap]||null;if(J.aoMapIntensity!==void 0)this.aoMapIntensity=J.aoMapIntensity;if(J.gradientMap!==void 0)this.gradientMap=Q[J.gradientMap]||null;if(J.clearcoatMap!==void 0)this.clearcoatMap=Q[J.clearcoatMap]||null;if(J.clearcoatRoughnessMap!==void 0)this.clearcoatRoughnessMap=Q[J.clearcoatRoughnessMap]||null;if(J.clearcoatNormalMap!==void 0)this.clearcoatNormalMap=Q[J.clearcoatNormalMap]||null;if(J.clearcoatNormalScale!==void 0)this.clearcoatNormalScale=new Y0().fromArray(J.clearcoatNormalScale);if(J.diffuseRoughnessMap!==void 0)this.diffuseRoughnessMap=Q[J.diffuseRoughnessMap]||null;if(J.iridescenceMap!==void 0)this.iridescenceMap=Q[J.iridescenceMap]||null;if(J.iridescenceThicknessMap!==void 0)this.iridescenceThicknessMap=Q[J.iridescenceThicknessMap]||null;if(J.transmissionMap!==void 0)this.transmissionMap=Q[J.transmissionMap]||null;if(J.thicknessMap!==void 0)this.thicknessMap=Q[J.thicknessMap]||null;if(J.anisotropyMap!==void 0)this.anisotropyMap=Q[J.anisotropyMap]||null;if(J.sheenColorMap!==void 0)this.sheenColorMap=Q[J.sheenColorMap]||null;if(J.sheenRoughnessMap!==void 0)this.sheenRoughnessMap=Q[J.sheenRoughnessMap]||null;return this}clone(){return new this.constructor().copy(this)}copy(J){this.name=J.name,this.blending=J.blending,this.side=J.side,this.vertexColors=J.vertexColors,this.opacity=J.opacity,this.transparent=J.transparent,this.blendSrc=J.blendSrc,this.blendDst=J.blendDst,this.blendEquation=J.blendEquation,this.blendSrcAlpha=J.blendSrcAlpha,this.blendDstAlpha=J.blendDstAlpha,this.blendEquationAlpha=J.blendEquationAlpha,this.blendColor.copy(J.blendColor),this.blendAlpha=J.blendAlpha,this.depthFunc=J.depthFunc,this.depthTest=J.depthTest,this.depthWrite=J.depthWrite,this.stencilWriteMask=J.stencilWriteMask,this.stencilFunc=J.stencilFunc,this.stencilRef=J.stencilRef,this.stencilFuncMask=J.stencilFuncMask,this.stencilFail=J.stencilFail,this.stencilZFail=J.stencilZFail,this.stencilZPass=J.stencilZPass,this.stencilWrite=J.stencilWrite;let Q=J.clippingPlanes,$=null;if(Q!==null){let Z=Q.length;$=Array(Z);for(let K=0;K!==Z;++K)$[K]=Q[K].clone()}return this.clippingPlanes=$,this.clipIntersection=J.clipIntersection,this.clipShadows=J.clipShadows,this.shadowSide=J.shadowSide,this.colorWrite=J.colorWrite,this.precision=J.precision,this.polygonOffset=J.polygonOffset,this.polygonOffsetFactor=J.polygonOffsetFactor,this.polygonOffsetUnits=J.polygonOffsetUnits,this.dithering=J.dithering,this.alphaTest=J.alphaTest,this.alphaHash=J.alphaHash,this.alphaToCoverage=J.alphaToCoverage,this.premultipliedAlpha=J.premultipliedAlpha,this.forceSinglePass=J.forceSinglePass,this.allowOverride=J.allowOverride,this.visible=J.visible,this.toneMapped=J.toneMapped,this.userData=JSON.parse(JSON.stringify(J.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(J){if(J===!0)this.version++}}var L9=new j,o6=new j,B7=new j,z7=new j;class H6{constructor(J=new j,Q=new j(0,0,-1)){this.origin=J,this.direction=Q}set(J,Q){return this.origin.copy(J),this.direction.copy(Q),this}copy(J){return this.origin.copy(J.origin),this.direction.copy(J.direction),this}at(J,Q){return Q.copy(this.origin).addScaledVector(this.direction,J)}lookAt(J){return this.direction.copy(J).sub(this.origin).normalize(),this}recast(J){return this.origin.copy(this.at(J,L9)),this}closestPointToPoint(J,Q){Q.subVectors(J,this.origin);let $=Q.dot(this.direction);if($<0)return Q.copy(this.origin);return Q.copy(this.origin).addScaledVector(this.direction,$)}distanceToPoint(J){return Math.sqrt(this.distanceSqToPoint(J))}distanceSqToPoint(J){let Q=L9.subVectors(J,this.origin).dot(this.direction);if(Q<0)return this.origin.distanceToSquared(J);return L9.copy(this.origin).addScaledVector(this.direction,Q),L9.distanceToSquared(J)}distanceSqToSegment(J,Q,$,Z){o6.copy(J).add(Q).multiplyScalar(0.5),B7.copy(Q).sub(J).normalize(),z7.copy(this.origin).sub(o6);let K=J.distanceTo(Q)*0.5,W=-this.direction.dot(B7),H=z7.dot(this.direction),Y=-z7.dot(B7),X=z7.lengthSq(),U=Math.abs(1-W*W),N,E,G,D;if(U>0)if(N=W*Y-H,E=W*H-Y,D=K*U,N>=0)if(E>=-D)if(E<=D){let R=1/U;N*=R,E*=R,G=N*(N+W*E+2*H)+E*(W*N+E+2*Y)+X}else E=K,N=Math.max(0,-(W*E+H)),G=-N*N+E*(E+2*Y)+X;else E=-K,N=Math.max(0,-(W*E+H)),G=-N*N+E*(E+2*Y)+X;else if(E<=-D)N=Math.max(0,-(-W*K+H)),E=N>0?-K:Math.min(Math.max(-K,-Y),K),G=-N*N+E*(E+2*Y)+X;else if(E<=D)N=0,E=Math.min(Math.max(-K,-Y),K),G=E*(E+2*Y)+X;else N=Math.max(0,-(W*K+H)),E=N>0?K:Math.min(Math.max(-K,-Y),K),G=-N*N+E*(E+2*Y)+X;else E=W>0?-K:K,N=Math.max(0,-(W*E+H)),G=-N*N+E*(E+2*Y)+X;if($)$.copy(this.origin).addScaledVector(this.direction,N);if(Z)Z.copy(o6).addScaledVector(B7,E);return G}intersectSphere(J,Q){if(J.radius<0)return null;L9.subVectors(J.center,this.origin);let $=L9.dot(this.direction),Z=L9.dot(L9)-$*$,K=J.radius*J.radius;if(Z>K)return null;let W=Math.sqrt(K-Z),H=$-W,Y=$+W;if(Y<0)return null;if(H<0)return this.at(Y,Q);return this.at(H,Q)}intersectsSphere(J){if(J.radius<0)return!1;return this.distanceSqToPoint(J.center)<=J.radius*J.radius}distanceToPlane(J){let Q=J.normal.dot(this.direction);if(Q===0){if(J.distanceToPoint(this.origin)===0)return 0;return null}let $=-(this.origin.dot(J.normal)+J.constant)/Q;return $>=0?$:null}intersectPlane(J,Q){let $=this.distanceToPlane(J);if($===null)return null;return this.at($,Q)}intersectsPlane(J){let Q=J.distanceToPoint(this.origin);if(Q===0)return!0;if(J.normal.dot(this.direction)*Q<0)return!0;return!1}intersectBox(J,Q){let $,Z,K,W,H,Y,X=1/this.direction.x,U=1/this.direction.y,N=1/this.direction.z,E=this.origin;if(X>=0)$=(J.min.x-E.x)*X,Z=(J.max.x-E.x)*X;else $=(J.max.x-E.x)*X,Z=(J.min.x-E.x)*X;if(U>=0)K=(J.min.y-E.y)*U,W=(J.max.y-E.y)*U;else K=(J.max.y-E.y)*U,W=(J.min.y-E.y)*U;if($>W||K>Z)return null;if(K>$||isNaN($))$=K;if(W<Z||isNaN(Z))Z=W;if(N>=0)H=(J.min.z-E.z)*N,Y=(J.max.z-E.z)*N;else H=(J.max.z-E.z)*N,Y=(J.min.z-E.z)*N;if($>Y||H>Z)return null;if(H>$||$!==$)$=H;if(Y<Z||Z!==Z)Z=Y;if(Z<0)return null;return this.at($>=0?$:Z,Q)}intersectsBox(J){return this.intersectBox(J,L9)!==null}intersectTriangle(J,Q,$,Z,K){let W=this.origin,H=this.direction,Y=H.x,X=H.y,U=H.z,N=J.x-W.x,E=J.y-W.y,G=J.z-W.z,D=Q.x-W.x,R=Q.y-W.y,k=Q.z-W.z,F=$.x-W.x,q=$.y-W.y,z=$.z-W.z,B=Math.abs(Y),V=Math.abs(X),_=Math.abs(U),C,O,I,P,f,S,p,a,w,c,n,x;if(B>=V&&B>=_)if(I=Y,S=N,w=D,x=F,Y>=0)C=X,O=U,P=E,f=G,p=R,a=k,c=q,n=z;else C=U,O=X,P=G,f=E,p=k,a=R,c=z,n=q;else if(V>=_)if(I=X,S=E,w=R,x=q,X>=0)C=U,O=Y,P=G,f=N,p=k,a=D,c=z,n=F;else C=Y,O=U,P=N,f=G,p=D,a=k,c=F,n=z;else if(I=U,S=G,w=k,x=z,U>=0)C=Y,O=X,P=N,f=E,p=D,a=R,c=F,n=q;else C=X,O=Y,P=E,f=N,p=R,a=D,c=q,n=F;if(I===0)return null;let K0=C/I,d=O/I,r=1/I,Q0=P-K0*S,B0=f-d*S,i=p-K0*w,$0=a-d*w,I0=c-K0*x,y0=n-d*x,v0=I0*$0-y0*i,L0=Q0*y0-B0*I0,$J=i*B0-$0*Q0;if(Z){if(v0<0||L0<0||$J<0)return null}else if((v0<0||L0<0||$J<0)&&(v0>0||L0>0||$J>0))return null;let c0=v0+L0+$J;if(c0===0)return null;let x0=r*(v0*S+L0*w+$J*x);if(c0>0?x0<0:x0>0)return null;return this.at(x0/c0,K)}applyMatrix4(J){return this.origin.applyMatrix4(J),this.direction.transformDirection(J),this}equals(J){return J.origin.equals(this.origin)&&J.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class F$ extends b9{constructor(J){super();this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new o0(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new dJ,this.combine=0,this.reflectivity=1,this.refractionRatio=0.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(J)}copy(J){return super.copy(J),this.color.copy(J.color),this.map=J.map,this.lightMap=J.lightMap,this.lightMapIntensity=J.lightMapIntensity,this.aoMap=J.aoMap,this.aoMapIntensity=J.aoMapIntensity,this.specularMap=J.specularMap,this.alphaMap=J.alphaMap,this.envMap=J.envMap,this.envMapRotation.copy(J.envMapRotation),this.combine=J.combine,this.reflectivity=J.reflectivity,this.refractionRatio=J.refractionRatio,this.wireframe=J.wireframe,this.wireframeLinewidth=J.wireframeLinewidth,this.wireframeLinecap=J.wireframeLinecap,this.wireframeLinejoin=J.wireframeLinejoin,this.fog=J.fog,this}}var VZ=new JJ,u9=new H6,I7=new h9,BZ=new j,A7=new j,_7=new j,C7=new j,a6=new j,P7=new j,zZ=new j,w7=new j;class xJ extends RJ{constructor(J=new vJ,Q=new F$){super();this.isMesh=!0,this.type="Mesh",this.geometry=J,this.material=Q,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(J,Q){if(super.copy(J,Q),J.morphTargetInfluences!==void 0)this.morphTargetInfluences=J.morphTargetInfluences.slice();else this.morphTargetInfluences=void 0;if(J.morphTargetDictionary!==void 0)this.morphTargetDictionary=Object.assign({},J.morphTargetDictionary);else this.morphTargetDictionary=void 0;return this.material=Array.isArray(J.material)?J.material.slice():J.material,this.geometry=J.geometry,this}updateMorphTargets(){let Q=this.geometry.morphAttributes,$=Object.keys(Q);if($.length>0){let Z=Q[$[0]];if(Z!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let K=0,W=Z.length;K<W;K++){let H=Z[K].name||String(K);this.morphTargetInfluences.push(0),this.morphTargetDictionary[H]=K}}}}getVertexPosition(J,Q){let $=this.geometry,Z=$.attributes.position,K=$.morphAttributes.position,W=$.morphTargetsRelative;Q.fromBufferAttribute(Z,J);let H=this.morphTargetInfluences;if(K&&H){P7.set(0,0,0);for(let Y=0,X=K.length;Y<X;Y++){let U=H[Y],N=K[Y];if(U===0)continue;if(a6.fromBufferAttribute(N,J),W)P7.addScaledVector(a6,U);else P7.addScaledVector(a6.sub(Q),U)}Q.add(P7)}return Q}intersectsFrustum(J){return J.intersectsObject(this)}raycast(J,Q){let $=this.geometry,Z=this.material,K=this.matrixWorld;if(Z===void 0)return;if($.boundingSphere===null)$.computeBoundingSphere();if(I7.copy($.boundingSphere),I7.applyMatrix4(K),u9.copy(J.ray).recast(J.near),I7.containsPoint(u9.origin)===!1){if(u9.intersectSphere(I7,BZ)===null)return;if(u9.origin.distanceToSquared(BZ)>(J.far-J.near)**2)return}if(VZ.copy(K).invert(),u9.copy(J.ray).applyMatrix4(VZ),$.boundingBox!==null){if(u9.intersectsBox($.boundingBox)===!1)return}this._computeIntersections(J,Q,u9)}_computeIntersections(J,Q,$){let Z,K=this.geometry,W=this.material,H=K.index,Y=K.attributes.position,X=K.attributes.uv,U=K.attributes.uv1,N=K.attributes.normal,E=K.groups,G=K.drawRange;if(H!==null)if(Array.isArray(W))for(let D=0,R=E.length;D<R;D++){let k=E[D],F=W[k.materialIndex],q=Math.max(k.start,G.start),z=Math.min(H.count,Math.min(k.start+k.count,G.start+G.count));for(let B=q,V=z;B<V;B+=3){let _=H.getX(B),C=H.getX(B+1),O=H.getX(B+2);if(Z=T7(this,F,J,$,X,U,N,_,C,O),Z)Z.faceIndex=Math.floor(B/3),Z.face.materialIndex=k.materialIndex,Q.push(Z)}}else{let D=Math.max(0,G.start),R=Math.min(H.count,G.start+G.count);for(let k=D,F=R;k<F;k+=3){let q=H.getX(k),z=H.getX(k+1),B=H.getX(k+2);if(Z=T7(this,W,J,$,X,U,N,q,z,B),Z)Z.faceIndex=Math.floor(k/3),Q.push(Z)}}else if(Y!==void 0)if(Array.isArray(W))for(let D=0,R=E.length;D<R;D++){let k=E[D],F=W[k.materialIndex],q=Math.max(k.start,G.start),z=Math.min(Y.count,Math.min(k.start+k.count,G.start+G.count));for(let B=q,V=z;B<V;B+=3){let _=B,C=B+1,O=B+2;if(Z=T7(this,F,J,$,X,U,N,_,C,O),Z)Z.faceIndex=Math.floor(B/3),Z.face.materialIndex=k.materialIndex,Q.push(Z)}}else{let D=Math.max(0,G.start),R=Math.min(Y.count,G.start+G.count);for(let k=D,F=R;k<F;k+=3){let q=k,z=k+1,B=k+2;if(Z=T7(this,W,J,$,X,U,N,q,z,B),Z)Z.faceIndex=Math.floor(k/3),Q.push(Z)}}}}function IH(J,Q,$,Z,K,W,H,Y){let X;if(Q.side===1)X=Z.intersectTriangle(H,W,K,!0,Y);else X=Z.intersectTriangle(K,W,H,Q.side===0,Y);if(X===null)return null;w7.copy(Y),w7.applyMatrix4(J.matrixWorld);let U=$.ray.origin.distanceTo(w7);if(U<$.near||U>$.far)return null;return{distance:U,point:w7.clone(),object:J}}function T7(J,Q,$,Z,K,W,H,Y,X,U){J.getVertexPosition(Y,A7),J.getVertexPosition(X,_7),J.getVertexPosition(U,C7);let N=IH(J,Q,$,Z,A7,_7,C7,zZ);if(N){let E=new j;if(sJ.getBarycoord(zZ,A7,_7,C7,E),K)N.uv=sJ.getInterpolatedAttribute(K,Y,X,U,E,new Y0);if(W)N.uv1=sJ.getInterpolatedAttribute(W,Y,X,U,E,new Y0);if(H){if(N.normal=sJ.getInterpolatedAttribute(H,Y,X,U,E,new j),N.normal.dot(Z.direction)>0)N.normal.multiplyScalar(-1)}let G={a:Y,b:X,c:U,normal:new j,materialIndex:0};sJ.getNormal(A7,_7,C7,G.normal),N.face=G,N.barycoord=E}return N}class Y6 extends PJ{constructor(J=null,Q=1,$=1,Z,K,W,H,Y,X=1003,U=1003,N,E){super(null,W,H,Y,X,U,Z,K,N,E);this.isDataTexture=!0,this.image={data:J,width:Q,height:$},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class l7 extends X9{constructor(J,Q,$,Z=1){super(J,Q,$);this.isInstancedBufferAttribute=!0,this.meshPerAttribute=Z}copy(J){return super.copy(J),this.meshPerAttribute=J.meshPerAttribute,this}toJSON(){let J=super.toJSON();return J.meshPerAttribute=this.meshPerAttribute,J.isInstancedBufferAttribute=!0,J}}var L8=new JJ,IZ=new JJ,S7=[],AZ=new Z9,AH=new JJ,g8=new xJ,p8=new h9;class K8 extends xJ{constructor(J,Q,$){super(J,Q);this.isInstancedMesh=!0,this.instanceMatrix=new l7(new Float32Array($*16),16),this.instanceColor=null,this.morphTexture=null,this.count=$,this.boundingBox=null,this.boundingSphere=null;for(let Z=0;Z<$;Z++)this.setMatrixAt(Z,AH)}computeBoundingBox(){let J=this.geometry,Q=this.count;if(this.boundingBox===null)this.boundingBox=new Z9;if(J.boundingBox===null)J.computeBoundingBox();this.boundingBox.makeEmpty();for(let $=0;$<Q;$++)this.getMatrixAt($,L8),AZ.copy(J.boundingBox).applyMatrix4(L8),this.boundingBox.union(AZ)}computeBoundingSphere(){let J=this.geometry,Q=this.count;if(this.boundingSphere===null)this.boundingSphere=new h9;if(J.boundingSphere===null)J.computeBoundingSphere();this.boundingSphere.makeEmpty();for(let $=0;$<Q;$++)this.getMatrixAt($,L8),p8.copy(J.boundingSphere).applyMatrix4(L8),this.boundingSphere.union(p8)}copy(J,Q){return super.copy(J,Q),this.instanceMatrix.copy(J.instanceMatrix),this.morphTexture=J.morphTexture!==null?J.morphTexture.clone():null,this.instanceColor=J.instanceColor!==null?J.instanceColor.clone():null,this.count=J.count,this.boundingBox=J.boundingBox!==null?J.boundingBox.clone():null,this.boundingSphere=J.boundingSphere!==null?J.boundingSphere.clone():null,this}getColorAt(J,Q){if(this.instanceColor===null)return Q.setRGB(1,1,1);else return Q.fromArray(this.instanceColor.array,J*3)}getMatrixAt(J,Q){return Q.fromArray(this.instanceMatrix.array,J*16)}getMorphAt(J,Q){let $=Q.morphTargetInfluences,Z=this.morphTexture.source.data.data,K=$.length+1,W=J*K+1;for(let H=0;H<$.length;H++)$[H]=Z[W+H]}raycast(J,Q){let $=this.matrixWorld,Z=this.count;if(g8.geometry=this.geometry,g8.material=this.material,g8.material===void 0)return;if(this.boundingSphere===null)this.computeBoundingSphere();if(p8.copy(this.boundingSphere),p8.applyMatrix4($),J.ray.intersectsSphere(p8)===!1)return;for(let K=0;K<Z;K++){this.getMatrixAt(K,L8),IZ.multiplyMatrices($,L8),g8.matrixWorld=IZ,g8.raycast(J,S7);for(let W=0,H=S7.length;W<H;W++){let Y=S7[W];Y.instanceId=K,Y.object=this,Q.push(Y)}S7.length=0}}setColorAt(J,Q){if(this.instanceColor===null)this.instanceColor=new l7(new Float32Array(this.instanceMatrix.count*3).fill(1),3);return Q.toArray(this.instanceColor.array,J*3),this}setMatrixAt(J,Q){return Q.toArray(this.instanceMatrix.array,J*16),this}setMorphAt(J,Q){let $=Q.morphTargetInfluences,Z=$.length+1;if(this.morphTexture===null)this.morphTexture=new Y6(new Float32Array(Z*this.count),Z,this.count,1028,1015);let K=this.morphTexture.source.data.data,W=0;for(let X=0;X<$.length;X++)W+=$[X];let H=this.geometry.morphTargetsRelative?1:1-W,Y=Z*J;return K[Y]=H,K.set($,Y+1),this}updateMorphTargets(){}dispose(){if(super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null)this.instanceColor.dispose();if(this.morphTexture!==null)this.morphTexture.dispose(),this.morphTexture=null}}var c9=new h9,_H=new Y0(0.5,0.5),j7=new j;class t9{constructor(J=new H9,Q=new H9,$=new H9,Z=new H9,K=new H9,W=new H9){this.planes=[J,Q,$,Z,K,W]}set(J,Q,$,Z,K,W){let H=this.planes;return H[0].copy(J),H[1].copy(Q),H[2].copy($),H[3].copy(Z),H[4].copy(K),H[5].copy(W),this}copy(J){let Q=this.planes;for(let $=0;$<6;$++)Q[$].copy(J.planes[$]);return this}setFromProjectionMatrix(J,Q=2000,$=!1){let Z=this.planes,K=J.elements,W=K[0],H=K[1],Y=K[2],X=K[3],U=K[4],N=K[5],E=K[6],G=K[7],D=K[8],R=K[9],k=K[10],F=K[11],q=K[12],z=K[13],B=K[14],V=K[15];if(Z[0].setComponents(X-W,G-U,F-D,V-q).normalize(),Z[1].setComponents(X+W,G+U,F+D,V+q).normalize(),Z[2].setComponents(X+H,G+N,F+R,V+z).normalize(),Z[3].setComponents(X-H,G-N,F-R,V-z).normalize(),$)Z[4].setComponents(Y,E,k,B).normalize(),Z[5].setComponents(X-Y,G-E,F-k,V-B).normalize();else if(Z[4].setComponents(X-Y,G-E,F-k,V-B).normalize(),Q===2000)Z[5].setComponents(X+Y,G+E,F+k,V+B).normalize();else if(Q===2001)Z[5].setComponents(Y,E,k,B).normalize();else throw Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+Q);return this}intersectsObject(J){if(J.boundingSphere!==void 0){if(J.boundingSphere===null)J.computeBoundingSphere();c9.copy(J.boundingSphere).applyMatrix4(J.matrixWorld)}else{let Q=J.geometry;if(Q.boundingSphere===null)Q.computeBoundingSphere();c9.copy(Q.boundingSphere).applyMatrix4(J.matrixWorld)}return this.intersectsSphere(c9)}intersectsSprite(J){c9.center.set(0,0,0);let Q=_H.distanceTo(J.center);return c9.radius=0.7071067811865476+Q,c9.applyMatrix4(J.matrixWorld),this.intersectsSphere(c9)}intersectsSphere(J){let Q=this.planes,$=J.center,Z=-J.radius;for(let K=0;K<6;K++)if(Q[K].distanceToPoint($)<Z)return!1;return!0}intersectsBox(J){let Q=this.planes;for(let $=0;$<6;$++){let Z=Q[$];if(j7.x=Z.normal.x>0?J.max.x:J.min.x,j7.y=Z.normal.y>0?J.max.y:J.min.y,j7.z=Z.normal.z>0?J.max.z:J.min.z,Z.distanceToPoint(j7)<0)return!1}return!0}containsPoint(J){let Q=this.planes;for(let $=0;$<6;$++)if(Q[$].distanceToPoint(J)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}var _Z=new JJ;class X6{constructor(){this.coordinateSystem=2000,this._frustums=[],this._count=0}setFromArrayCamera(J){let Q=J.cameras,$=this._frustums;for(let Z=0;Z<Q.length;Z++){let K=Q[Z];if(_Z.multiplyMatrices(K.projectionMatrix,K.matrixWorldInverse),$[Z]===void 0)$[Z]=new t9;$[Z].setFromProjectionMatrix(_Z,K.coordinateSystem,K.reversedDepth)}return this._count=Q.length,this}getFrustum(J){return this._frustums[J]}intersectsObject(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].intersectsObject(J))return!0;return!1}intersectsSprite(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].intersectsSprite(J))return!0;return!1}intersectsSphere(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].intersectsSphere(J))return!0;return!1}intersectsBox(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].intersectsBox(J))return!0;return!1}containsPoint(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].containsPoint(J))return!0;return!1}copy(J){this.coordinateSystem=J.coordinateSystem;let Q=this._frustums,$=J._frustums;for(let Z=0;Z<J._count;Z++){if(Q[Z]===void 0)Q[Z]=new t9;Q[Z].copy($[Z])}return this._count=J._count,this}clone(){return new X6().copy(this)}}class D$ extends b9{constructor(J){super();this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new o0(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(J)}copy(J){return super.copy(J),this.color.copy(J.color),this.map=J.map,this.alphaMap=J.alphaMap,this.size=J.size,this.sizeAttenuation=J.sizeAttenuation,this.fog=J.fog,this}}var CZ=new JJ,$Q=new H6,y7=new h9,v7=new j;class cK extends RJ{constructor(J=new vJ,Q=new D$){super();this.isPoints=!0,this.type="Points",this.geometry=J,this.material=Q,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(J,Q){if(super.copy(J,Q),J.morphTargetInfluences!==void 0)this.morphTargetInfluences=J.morphTargetInfluences.slice();else this.morphTargetInfluences=void 0;if(J.morphTargetDictionary!==void 0)this.morphTargetDictionary=Object.assign({},J.morphTargetDictionary);else this.morphTargetDictionary=void 0;return this.material=Array.isArray(J.material)?J.material.slice():J.material,this.geometry=J.geometry,this}intersectsFrustum(J){return J.intersectsObject(this)}raycast(J,Q){let $=this.geometry,Z=this.matrixWorld,K=J.params.Points.threshold,W=$.drawRange;if($.boundingSphere===null)$.computeBoundingSphere();if(y7.copy($.boundingSphere),y7.applyMatrix4(Z),y7.radius+=K,J.ray.intersectsSphere(y7)===!1)return;CZ.copy(Z).invert(),$Q.copy(J.ray).applyMatrix4(CZ);let H=K/((this.scale.x+this.scale.y+this.scale.z)/3),Y=H*H,X=$.index,N=$.attributes.position;if(X!==null){let E=Math.max(0,W.start),G=Math.min(X.count,W.start+W.count);for(let D=E,R=G;D<R;D++){let k=X.getX(D);v7.fromBufferAttribute(N,k),PZ(v7,k,Y,Z,J,Q,this)}}else{let E=Math.max(0,W.start),G=Math.min(N.count,W.start+W.count);for(let D=E,R=G;D<R;D++)v7.fromBufferAttribute(N,D),PZ(v7,D,Y,Z,J,Q,this)}}updateMorphTargets(){let Q=this.geometry.morphAttributes,$=Object.keys(Q);if($.length>0){let Z=Q[$[0]];if(Z!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let K=0,W=Z.length;K<W;K++){let H=Z[K].name||String(K);this.morphTargetInfluences.push(0),this.morphTargetDictionary[H]=K}}}}}function PZ(J,Q,$,Z,K,W,H){let Y=$Q.distanceSqToPoint(J);if(Y<$){let X=new j;$Q.closestPointToPoint(J,X),X.applyMatrix4(Z);let U=K.ray.origin.distanceTo(X);if(U<K.near||U>K.far)return;W.push({distance:U,distanceToRay:Math.sqrt(Y),point:X,index:Q,face:null,faceIndex:null,barycoord:null,object:H})}}class U6 extends PJ{constructor(J=[],Q=301,$,Z,K,W,H,Y,X,U){super(J,Q,$,Z,K,W,H,Y,X,U);this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(J){this.image=J}}class G6 extends PJ{constructor(J,Q,$,Z,K,W,H,Y,X){super(J,Q,$,Z,K,W,H,Y,X);this.isCanvasTexture=!0,this.needsUpdate=!0}}class x9 extends PJ{constructor(J,Q,$=1014,Z,K,W,H=1003,Y=1003,X,U=1026,N=1){if(U!==1026&&U!==1027)throw Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let E={width:J,height:Q,depth:N};super(E,Z,K,W,H,Y,U,$,X);this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(J){return super.copy(J),this.source=new J7(Object.assign({},J.image)),this.compareFunction=J.compareFunction,this}toJSON(J){let Q=super.toJSON(J);return Q.compareFunction=this.compareFunction,Q}}class N6 extends x9{constructor(J,Q=1014,$=301,Z,K,W=1003,H=1003,Y,X=1026){let U={width:J,height:J,depth:1},N=[U,U,U,U,U,U];super(J,J,Q,$,Z,K,W,H,Y,X);this.image=N,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(J){this.image=J}}class E6 extends PJ{constructor(J=null){super();this.sourceTexture=J,this.isExternalTexture=!0}copy(J){return super.copy(J),this.sourceTexture=J.sourceTexture,this}}class K9 extends vJ{constructor(J=1,Q=1,$=1,Z=1,K=1,W=1){super();this.type="BoxGeometry",this.parameters={width:J,height:Q,depth:$,widthSegments:Z,heightSegments:K,depthSegments:W};let H=this;Z=Math.floor(Z),K=Math.floor(K),W=Math.floor(W);let Y=[],X=[],U=[],N=[],E=0,G=0;D("z","y","x",-1,-1,$,Q,J,W,K,0),D("z","y","x",1,-1,$,Q,-J,W,K,1),D("x","z","y",1,1,J,$,Q,Z,W,2),D("x","z","y",1,-1,J,$,-Q,Z,W,3),D("x","y","z",1,-1,J,Q,$,Z,K,4),D("x","y","z",-1,-1,J,Q,-$,Z,K,5),this.setIndex(Y),this.setAttribute("position",new HJ(X,3)),this.setAttribute("normal",new HJ(U,3)),this.setAttribute("uv",new HJ(N,2));function D(R,k,F,q,z,B,V,_,C,O,I){let P=B/C,f=V/O,S=B/2,p=V/2,a=_/2,w=C+1,c=O+1,n=0,x=0,K0=new j;for(let d=0;d<c;d++){let r=d*f-p;for(let Q0=0;Q0<w;Q0++){let B0=Q0*P-S;K0[R]=B0*q,K0[k]=r*z,K0[F]=a,X.push(K0.x,K0.y,K0.z),K0[R]=0,K0[k]=0,K0[F]=_>0?1:-1,U.push(K0.x,K0.y,K0.z),N.push(Q0/C),N.push(1-d/O),n+=1}}for(let d=0;d<O;d++)for(let r=0;r<C;r++){let Q0=E+r+w*d,B0=E+r+w*(d+1),i=E+(r+1)+w*(d+1),$0=E+(r+1)+w*d;Y.push(Q0,B0,$0),Y.push(B0,i,$0),x+=6}H.addGroup(G,x,I),G+=x,E+=n}}copy(J){return super.copy(J),this.parameters=Object.assign({},J.parameters),this}static fromJSON(J){return new K9(J.width,J.height,J.depth,J.widthSegments,J.heightSegments,J.depthSegments)}}class O$ extends vJ{constructor(J=1,Q=32,$=0,Z=Math.PI*2){super();this.type="CircleGeometry",this.parameters={radius:J,segments:Q,thetaStart:$,thetaLength:Z},Q=Math.max(3,Q);let K=[],W=[],H=[],Y=[],X=new j,U=new Y0;W.push(0,0,0),H.push(0,0,1),Y.push(0.5,0.5);for(let N=0,E=3;N<=Q;N++,E+=3){let G=$+N/Q*Z;X.x=J*Math.cos(G),X.y=J*Math.sin(G),W.push(X.x,X.y,X.z),H.push(0,0,1),U.x=(W[E]/J+1)/2,U.y=(W[E+1]/J+1)/2,Y.push(U.x,U.y)}for(let N=1;N<=Q;N++)K.push(N,N+1,0);this.setIndex(K),this.setAttribute("position",new HJ(W,3)),this.setAttribute("normal",new HJ(H,3)),this.setAttribute("uv",new HJ(Y,2))}copy(J){return super.copy(J),this.parameters=Object.assign({},J.parameters),this}static fromJSON(J){return new O$(J.radius,J.segments,J.thetaStart,J.thetaLength)}}class $7 extends vJ{constructor(J=1,Q=1,$=1,Z=32,K=1,W=!1,H=0,Y=Math.PI*2){super();this.type="CylinderGeometry",this.parameters={radiusTop:J,radiusBottom:Q,height:$,radialSegments:Z,heightSegments:K,openEnded:W,thetaStart:H,thetaLength:Y};let X=this;Z=Math.floor(Z),K=Math.floor(K);let U=[],N=[],E=[],G=[],D=0,R=[],k=$/2,F=0;if(q(),W===!1){if(J>0)z(!0);if(Q>0)z(!1)}this.setIndex(U),this.setAttribute("position",new HJ(N,3)),this.setAttribute("normal",new HJ(E,3)),this.setAttribute("uv",new HJ(G,2));function q(){let B=new j,V=new j,_=0,C=(Q-J)/$;for(let O=0;O<=K;O++){let I=[],P=O/K,f=P*(Q-J)+J;for(let S=0;S<=Z;S++){let p=S/Z,a=p*Y+H,w=Math.sin(a),c=Math.cos(a);V.x=f*w,V.y=-P*$+k,V.z=f*c,N.push(V.x,V.y,V.z),B.set(w,C,c).normalize(),E.push(B.x,B.y,B.z),G.push(p,1-P),I.push(D++)}R.push(I)}for(let O=0;O<Z;O++)for(let I=0;I<K;I++){let P=R[I][O],f=R[I+1][O],S=R[I+1][O+1],p=R[I][O+1];if(J>0||I!==0)U.push(P,f,p),_+=3;if(Q>0||I!==K-1)U.push(f,S,p),_+=3}X.addGroup(F,_,0),F+=_}function z(B){let V=D,_=new Y0,C=new j,O=0,I=B===!0?J:Q,P=B===!0?1:-1;for(let S=1;S<=Z;S++)N.push(0,k*P,0),E.push(0,P,0),G.push(0.5,0.5),D++;let f=D;for(let S=0;S<=Z;S++){let a=S/Z*Y+H,w=Math.cos(a),c=Math.sin(a);C.x=I*c,C.y=k*P,C.z=I*w,N.push(C.x,C.y,C.z),E.push(0,P,0),_.x=w*0.5+0.5,_.y=c*0.5*P+0.5,G.push(_.x,_.y),D++}for(let S=0;S<Z;S++){let p=V+S,a=f+S;if(B===!0)U.push(a,a+1,p);else U.push(a+1,a,p);O+=3}X.addGroup(F,O,B===!0?1:2),F+=O}}copy(J){return super.copy(J),this.parameters=Object.assign({},J.parameters),this}static fromJSON(J){return new $7(J.radiusTop,J.radiusBottom,J.height,J.radialSegments,J.heightSegments,J.openEnded,J.thetaStart,J.thetaLength)}}class q6 extends vJ{constructor(J=[],Q=[],$=1,Z=0){super();this.type="PolyhedronGeometry",this.parameters={vertices:J,indices:Q,radius:$,detail:Z};let K=[],W=[];if(H(Z),X($),U(),this.setAttribute("position",new HJ(K,3)),this.setAttribute("normal",new HJ(K.slice(),3)),this.setAttribute("uv",new HJ(W,2)),Z===0)this.computeVertexNormals();else this.normalizeNormals();function H(q){let z=new j,B=new j,V=new j;for(let _=0;_<Q.length;_+=3)G(Q[_+0],z),G(Q[_+1],B),G(Q[_+2],V),Y(z,B,V,q)}function Y(q,z,B,V){let _=V+1,C=[];for(let O=0;O<=_;O++){C[O]=[];let I=q.clone().lerp(B,O/_),P=z.clone().lerp(B,O/_),f=_-O;for(let S=0;S<=f;S++)if(S===0&&O===_)C[O][S]=I;else C[O][S]=I.clone().lerp(P,S/f)}for(let O=0;O<_;O++)for(let I=0;I<2*(_-O)-1;I++){let P=Math.floor(I/2);if(I%2===0)E(C[O][P+1]),E(C[O+1][P]),E(C[O][P]);else E(C[O][P+1]),E(C[O+1][P+1]),E(C[O+1][P])}}function X(q){let z=new j;for(let B=0;B<K.length;B+=3)z.x=K[B+0],z.y=K[B+1],z.z=K[B+2],z.normalize().multiplyScalar(q),K[B+0]=z.x,K[B+1]=z.y,K[B+2]=z.z}function U(){let q=new j;for(let z=0;z<K.length;z+=3){q.x=K[z+0],q.y=K[z+1],q.z=K[z+2];let B=k(q)/2/Math.PI+0.5,V=F(q)/Math.PI+0.5;W.push(B,1-V)}D(),N()}function N(){for(let q=0;q<W.length;q+=6){let z=W[q+0],B=W[q+2],V=W[q+4],_=Math.max(z,B,V),C=Math.min(z,B,V);if(_>0.9&&C<0.1){if(z<0.2)W[q+0]+=1;if(B<0.2)W[q+2]+=1;if(V<0.2)W[q+4]+=1}}}function E(q){K.push(q.x,q.y,q.z)}function G(q,z){let B=q*3;z.x=J[B+0],z.y=J[B+1],z.z=J[B+2]}function D(){let q=new j,z=new j,B=new j,V=new j,_=new Y0,C=new Y0,O=new Y0;for(let I=0,P=0;I<K.length;I+=9,P+=6){q.set(K[I+0],K[I+1],K[I+2]),z.set(K[I+3],K[I+4],K[I+5]),B.set(K[I+6],K[I+7],K[I+8]),_.set(W[P+0],W[P+1]),C.set(W[P+2],W[P+3]),O.set(W[P+4],W[P+5]),V.copy(q).add(z).add(B).divideScalar(3);let f=k(V);R(_,P+0,q,f),R(C,P+2,z,f),R(O,P+4,B,f)}}function R(q,z,B,V){if(V<0&&q.x===1)W[z]=q.x-1;if(B.x===0&&B.z===0)W[z]=V/2/Math.PI+0.5}function k(q){return Math.atan2(q.z,-q.x)}function F(q){return Math.atan2(-q.y,Math.sqrt(q.x*q.x+q.z*q.z))}}copy(J){return super.copy(J),this.parameters=Object.assign({},J.parameters),this}static fromJSON(J){return new q6(J.vertices,J.indices,J.radius,J.detail)}}class aJ{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){T0("Curve: .getPoint() not implemented.")}getPointAt(J,Q){let $=this.getUtoTmapping(J);return this.getPoint($,Q)}getPoints(J=5){let Q=[];for(let $=0;$<=J;$++)Q.push(this.getPoint($/J));return Q}getSpacedPoints(J=5){let Q=[];for(let $=0;$<=J;$++)Q.push(this.getPointAt($/J));return Q}getLength(){let J=this.getLengths();return J[J.length-1]}getLengths(J=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===J+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let Q=[],$,Z=this.getPoint(0),K=0;Q.push(0);for(let W=1;W<=J;W++)$=this.getPoint(W/J),K+=$.distanceTo(Z),Q.push(K),Z=$;return this.cacheArcLengths=Q,Q}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(J,Q=null){let $=this.getLengths(),Z=0,K=$.length,W;if(Q)W=Q;else W=J*$[K-1];let H=0,Y=K-1,X;while(H<=Y)if(Z=Math.floor(H+(Y-H)/2),X=$[Z]-W,X<0)H=Z+1;else if(X>0)Y=Z-1;else{Y=Z;break}if(Z=Y,$[Z]===W)return Z/(K-1);let U=$[Z],E=$[Z+1]-U,G=(W-U)/E;return(Z+G)/(K-1)}getTangent(J,Q){let Z=J-0.0001,K=J+0.0001;if(Z<0)Z=0;if(K>1)K=1;let W=this.getPoint(Z),H=this.getPoint(K),Y=Q||(W.isVector2?new Y0:new j);return Y.copy(H).sub(W).normalize(),Y}getTangentAt(J,Q){let $=this.getUtoTmapping(J);return this.getTangent($,Q)}computeFrenetFrames(J,Q=!1){let $=new j,Z=[],K=[],W=[],H=new j,Y=new JJ;for(let G=0;G<=J;G++){let D=G/J;Z[G]=this.getTangentAt(D,new j)}K[0]=new j,W[0]=new j;let X=Number.MAX_VALUE,U=Math.abs(Z[0].x),N=Math.abs(Z[0].y),E=Math.abs(Z[0].z);if(U<=X)X=U,$.set(1,0,0);if(N<=X)X=N,$.set(0,1,0);if(E<=X)$.set(0,0,1);H.crossVectors(Z[0],$).normalize(),K[0].crossVectors(Z[0],H),W[0].crossVectors(Z[0],K[0]);for(let G=1;G<=J;G++){if(K[G]=K[G-1].clone(),W[G]=W[G-1].clone(),H.crossVectors(Z[G-1],Z[G]),H.length()>Number.EPSILON){H.normalize();let D=Math.acos(n0(Z[G-1].dot(Z[G]),-1,1));K[G].applyMatrix4(Y.makeRotationAxis(H,D))}W[G].crossVectors(Z[G],K[G])}if(Q===!0){let G=Math.acos(n0(K[0].dot(K[J]),-1,1));if(G/=J,Z[0].dot(H.crossVectors(K[0],K[J]))>0)G=-G;for(let D=1;D<=J;D++)K[D].applyMatrix4(Y.makeRotationAxis(Z[D],G*D)),W[D].crossVectors(Z[D],K[D])}return{tangents:Z,normals:K,binormals:W}}clone(){return new this.constructor().copy(this)}copy(J){return this.arcLengthDivisions=J.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let J={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return J.arcLengthDivisions=this.arcLengthDivisions,J.type=this.type,J}fromJSON(J){return this.arcLengthDivisions=J.arcLengthDivisions,this.cacheArcLengths=null,this}}class Z7 extends aJ{constructor(J=0,Q=0,$=1,Z=1,K=0,W=Math.PI*2,H=!1,Y=0){super();this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=J,this.aY=Q,this.xRadius=$,this.yRadius=Z,this.aStartAngle=K,this.aEndAngle=W,this.aClockwise=H,this.aRotation=Y}getPoint(J,Q=new Y0){let $=Q,Z=Math.PI*2,K=this.aEndAngle-this.aStartAngle,W=Math.abs(K)<Number.EPSILON;while(K<0)K+=Z;while(K>Z)K-=Z;if(K<Number.EPSILON)if(W)K=0;else K=Z;if(this.aClockwise===!0&&!W)if(K===Z)K=-Z;else K=K-Z;let H=this.aStartAngle+J*K,Y=this.aX+this.xRadius*Math.cos(H),X=this.aY+this.yRadius*Math.sin(H);if(this.aRotation!==0){let U=Math.cos(this.aRotation),N=Math.sin(this.aRotation),E=Y-this.aX,G=X-this.aY;Y=E*U-G*N+this.aX,X=E*N+G*U+this.aY}return $.set(Y,X)}copy(J){return super.copy(J),this.aX=J.aX,this.aY=J.aY,this.xRadius=J.xRadius,this.yRadius=J.yRadius,this.aStartAngle=J.aStartAngle,this.aEndAngle=J.aEndAngle,this.aClockwise=J.aClockwise,this.aRotation=J.aRotation,this}toJSON(){let J=super.toJSON();return J.aX=this.aX,J.aY=this.aY,J.xRadius=this.xRadius,J.yRadius=this.yRadius,J.aStartAngle=this.aStartAngle,J.aEndAngle=this.aEndAngle,J.aClockwise=this.aClockwise,J.aRotation=this.aRotation,J}fromJSON(J){return super.fromJSON(J),this.aX=J.aX,this.aY=J.aY,this.xRadius=J.xRadius,this.yRadius=J.yRadius,this.aStartAngle=J.aStartAngle,this.aEndAngle=J.aEndAngle,this.aClockwise=J.aClockwise,this.aRotation=J.aRotation,this}}class R$ extends Z7{constructor(J,Q,$,Z,K,W){super(J,Q,$,$,Z,K,W);this.isArcCurve=!0,this.type="ArcCurve"}}function M$(){let J=0,Q=0,$=0,Z=0;function K(W,H,Y,X){J=W,Q=Y,$=-3*W+3*H-2*Y-X,Z=2*W-2*H+Y+X}return{initCatmullRom:function(W,H,Y,X,U){K(H,Y,U*(Y-W),U*(X-H))},initNonuniformCatmullRom:function(W,H,Y,X,U,N,E){let G=(H-W)/U-(Y-W)/(U+N)+(Y-H)/N,D=(Y-H)/N-(X-H)/(N+E)+(X-Y)/E;G*=N,D*=N,K(H,Y,G,D)},calc:function(W){let H=W*W,Y=H*W;return J+Q*W+$*H+Z*Y}}}var wZ=new j,TZ=new j,r6=new M$,t6=new M$,e6=new M$;class k$ extends aJ{constructor(J=[],Q=!1,$="centripetal",Z=0.5){super();this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=J,this.closed=Q,this.curveType=$,this.tension=Z}getPoint(J,Q=new j){let $=Q,Z=this.points,K=Z.length,W=(K-(this.closed?0:1))*J,H=Math.floor(W),Y=W-H;if(this.closed)H+=H>0?0:(Math.floor(Math.abs(H)/K)+1)*K;else if(Y===0&&H===K-1)H=K-2,Y=1;let X,U;if(this.closed||H>0)X=Z[(H-1)%K];else TZ.subVectors(Z[0],Z[1]).add(Z[0]),X=TZ;let N=Z[H%K],E=Z[(H+1)%K];if(this.closed||H+2<K)U=Z[(H+2)%K];else wZ.subVectors(Z[K-1],Z[K-2]).add(Z[K-1]),U=wZ;if(this.curveType==="centripetal"||this.curveType==="chordal"){let G=this.curveType==="chordal"?0.5:0.25,D=Math.pow(X.distanceToSquared(N),G),R=Math.pow(N.distanceToSquared(E),G),k=Math.pow(E.distanceToSquared(U),G);if(R<0.0001)R=1;if(D<0.0001)D=R;if(k<0.0001)k=R;r6.initNonuniformCatmullRom(X.x,N.x,E.x,U.x,D,R,k),t6.initNonuniformCatmullRom(X.y,N.y,E.y,U.y,D,R,k),e6.initNonuniformCatmullRom(X.z,N.z,E.z,U.z,D,R,k)}else if(this.curveType==="catmullrom")r6.initCatmullRom(X.x,N.x,E.x,U.x,this.tension),t6.initCatmullRom(X.y,N.y,E.y,U.y,this.tension),e6.initCatmullRom(X.z,N.z,E.z,U.z,this.tension);return $.set(r6.calc(Y),t6.calc(Y),e6.calc(Y)),$}copy(J){super.copy(J),this.points=[];for(let Q=0,$=J.points.length;Q<$;Q++){let Z=J.points[Q];this.points.push(Z.clone())}return this.closed=J.closed,this.curveType=J.curveType,this.tension=J.tension,this}toJSON(){let J=super.toJSON();J.points=[];for(let Q=0,$=this.points.length;Q<$;Q++){let Z=this.points[Q];J.points.push(Z.toArray())}return J.closed=this.closed,J.curveType=this.curveType,J.tension=this.tension,J}fromJSON(J){super.fromJSON(J),this.points=[];for(let Q=0,$=J.points.length;Q<$;Q++){let Z=J.points[Q];this.points.push(new j().fromArray(Z))}return this.closed=J.closed,this.curveType=J.curveType,this.tension=J.tension,this}}function SZ(J,Q,$,Z,K){let W=(Z-Q)*0.5,H=(K-$)*0.5,Y=J*J,X=J*Y;return(2*$-2*Z+W+H)*X+(-3*$+3*Z-2*W-H)*Y+W*J+$}function CH(J,Q){let $=1-J;return $*$*Q}function PH(J,Q){return 2*(1-J)*J*Q}function wH(J,Q){return J*J*Q}function d8(J,Q,$,Z){return CH(J,Q)+PH(J,$)+wH(J,Z)}function TH(J,Q){let $=1-J;return $*$*$*Q}function SH(J,Q){let $=1-J;return 3*$*$*J*Q}function jH(J,Q){return 3*(1-J)*J*J*Q}function yH(J,Q){return J*J*J*Q}function u8(J,Q,$,Z,K){return TH(J,Q)+SH(J,$)+jH(J,Z)+yH(J,K)}class F6 extends aJ{constructor(J=new Y0,Q=new Y0,$=new Y0,Z=new Y0){super();this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=J,this.v1=Q,this.v2=$,this.v3=Z}getPoint(J,Q=new Y0){let $=Q,Z=this.v0,K=this.v1,W=this.v2,H=this.v3;return $.set(u8(J,Z.x,K.x,W.x,H.x),u8(J,Z.y,K.y,W.y,H.y)),$}copy(J){return super.copy(J),this.v0.copy(J.v0),this.v1.copy(J.v1),this.v2.copy(J.v2),this.v3.copy(J.v3),this}toJSON(){let J=super.toJSON();return J.v0=this.v0.toArray(),J.v1=this.v1.toArray(),J.v2=this.v2.toArray(),J.v3=this.v3.toArray(),J}fromJSON(J){return super.fromJSON(J),this.v0.fromArray(J.v0),this.v1.fromArray(J.v1),this.v2.fromArray(J.v2),this.v3.fromArray(J.v3),this}}class L$ extends aJ{constructor(J=new j,Q=new j,$=new j,Z=new j){super();this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=J,this.v1=Q,this.v2=$,this.v3=Z}getPoint(J,Q=new j){let $=Q,Z=this.v0,K=this.v1,W=this.v2,H=this.v3;return $.set(u8(J,Z.x,K.x,W.x,H.x),u8(J,Z.y,K.y,W.y,H.y),u8(J,Z.z,K.z,W.z,H.z)),$}copy(J){return super.copy(J),this.v0.copy(J.v0),this.v1.copy(J.v1),this.v2.copy(J.v2),this.v3.copy(J.v3),this}toJSON(){let J=super.toJSON();return J.v0=this.v0.toArray(),J.v1=this.v1.toArray(),J.v2=this.v2.toArray(),J.v3=this.v3.toArray(),J}fromJSON(J){return super.fromJSON(J),this.v0.fromArray(J.v0),this.v1.fromArray(J.v1),this.v2.fromArray(J.v2),this.v3.fromArray(J.v3),this}}class D6 extends aJ{constructor(J=new Y0,Q=new Y0){super();this.isLineCurve=!0,this.type="LineCurve",this.v1=J,this.v2=Q}getPoint(J,Q=new Y0){let $=Q;if(J===1)$.copy(this.v2);else $.copy(this.v2).sub(this.v1),$.multiplyScalar(J).add(this.v1);return $}getPointAt(J,Q){return this.getPoint(J,Q)}getTangent(J,Q=new Y0){return Q.subVectors(this.v2,this.v1).normalize()}getTangentAt(J,Q){return this.getTangent(J,Q)}copy(J){return super.copy(J),this.v1.copy(J.v1),this.v2.copy(J.v2),this}toJSON(){let J=super.toJSON();return J.v1=this.v1.toArray(),J.v2=this.v2.toArray(),J}fromJSON(J){return super.fromJSON(J),this.v1.fromArray(J.v1),this.v2.fromArray(J.v2),this}}class V$ extends aJ{constructor(J=new j,Q=new j){super();this.isLineCurve3=!0,this.type="LineCurve3",this.v1=J,this.v2=Q}getPoint(J,Q=new j){let $=Q;if(J===1)$.copy(this.v2);else $.copy(this.v2).sub(this.v1),$.multiplyScalar(J).add(this.v1);return $}getPointAt(J,Q){return this.getPoint(J,Q)}getTangent(J,Q=new j){return Q.subVectors(this.v2,this.v1).normalize()}getTangentAt(J,Q){return this.getTangent(J,Q)}copy(J){return super.copy(J),this.v1.copy(J.v1),this.v2.copy(J.v2),this}toJSON(){let J=super.toJSON();return J.v1=this.v1.toArray(),J.v2=this.v2.toArray(),J}fromJSON(J){return super.fromJSON(J),this.v1.fromArray(J.v1),this.v2.fromArray(J.v2),this}}class O6 extends aJ{constructor(J=new Y0,Q=new Y0,$=new Y0){super();this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=J,this.v1=Q,this.v2=$}getPoint(J,Q=new Y0){let $=Q,Z=this.v0,K=this.v1,W=this.v2;return $.set(d8(J,Z.x,K.x,W.x),d8(J,Z.y,K.y,W.y)),$}copy(J){return super.copy(J),this.v0.copy(J.v0),this.v1.copy(J.v1),this.v2.copy(J.v2),this}toJSON(){let J=super.toJSON();return J.v0=this.v0.toArray(),J.v1=this.v1.toArray(),J.v2=this.v2.toArray(),J}fromJSON(J){return super.fromJSON(J),this.v0.fromArray(J.v0),this.v1.fromArray(J.v1),this.v2.fromArray(J.v2),this}}class B$ extends aJ{constructor(J=new j,Q=new j,$=new j){super();this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=J,this.v1=Q,this.v2=$}getPoint(J,Q=new j){let $=Q,Z=this.v0,K=this.v1,W=this.v2;return $.set(d8(J,Z.x,K.x,W.x),d8(J,Z.y,K.y,W.y),d8(J,Z.z,K.z,W.z)),$}copy(J){return super.copy(J),this.v0.copy(J.v0),this.v1.copy(J.v1),this.v2.copy(J.v2),this}toJSON(){let J=super.toJSON();return J.v0=this.v0.toArray(),J.v1=this.v1.toArray(),J.v2=this.v2.toArray(),J}fromJSON(J){return super.fromJSON(J),this.v0.fromArray(J.v0),this.v1.fromArray(J.v1),this.v2.fromArray(J.v2),this}}class R6 extends aJ{constructor(J=[]){super();this.isSplineCurve=!0,this.type="SplineCurve",this.points=J}getPoint(J,Q=new Y0){let $=Q,Z=this.points,K=(Z.length-1)*J,W=Math.floor(K),H=K-W,Y=Z[W===0?W:W-1],X=Z[W],U=Z[W>Z.length-2?Z.length-1:W+1],N=Z[W>Z.length-3?Z.length-1:W+2];return $.set(SZ(H,Y.x,X.x,U.x,N.x),SZ(H,Y.y,X.y,U.y,N.y)),$}copy(J){super.copy(J),this.points=[];for(let Q=0,$=J.points.length;Q<$;Q++){let Z=J.points[Q];this.points.push(Z.clone())}return this}toJSON(){let J=super.toJSON();J.points=[];for(let Q=0,$=this.points.length;Q<$;Q++){let Z=this.points[Q];J.points.push(Z.toArray())}return J}fromJSON(J){super.fromJSON(J),this.points=[];for(let Q=0,$=J.points.length;Q<$;Q++){let Z=J.points[Q];this.points.push(new Y0().fromArray(Z))}return this}}var ZQ=Object.freeze({__proto__:null,ArcCurve:R$,CatmullRomCurve3:k$,CubicBezierCurve:F6,CubicBezierCurve3:L$,EllipseCurve:Z7,LineCurve:D6,LineCurve3:V$,QuadraticBezierCurve:O6,QuadraticBezierCurve3:B$,SplineCurve:R6});class z$ extends aJ{constructor(){super();this.type="CurvePath",this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(J){this.curves.push(J)}closePath(){let J=this.curves[0].getPoint(0),Q=this.curves[this.curves.length-1].getPoint(1);if(!J.equals(Q)){let $=J.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new ZQ[$](Q,J))}return this}getPoint(J,Q){let $=J*this.getLength(),Z=this.getCurveLengths(),K=0;while(K<Z.length){if(Z[K]>=$){let W=Z[K]-$,H=this.curves[K],Y=H.getLength(),X=Y===0?0:1-W/Y;return H.getPointAt(X,Q)}K++}return null}getLength(){let J=this.getCurveLengths();return J[J.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let J=[],Q=0;for(let $=0,Z=this.curves.length;$<Z;$++)Q+=this.curves[$].getLength(),J.push(Q);return this.cacheLengths=J,J}getSpacedPoints(J=40){let Q=[];for(let $=0;$<=J;$++)Q.push(this.getPoint($/J));if(this.autoClose)Q.push(Q[0]);return Q}getPoints(J=12){let Q=[],$;for(let Z=0,K=this.curves;Z<K.length;Z++){let W=K[Z],H=W.isEllipseCurve?J*2:W.isLineCurve||W.isLineCurve3?1:W.isSplineCurve?J*W.points.length:J,Y=W.getPoints(H);for(let X=0;X<Y.length;X++){let U=Y[X];if($&&$.equals(U))continue;Q.push(U),$=U}}if(this.autoClose&&Q.length>1&&!Q[Q.length-1].equals(Q[0]))Q.push(Q[0]);return Q}copy(J){super.copy(J),this.curves=[];for(let Q=0,$=J.curves.length;Q<$;Q++){let Z=J.curves[Q];this.curves.push(Z.clone())}return this.autoClose=J.autoClose,this.cacheLengths=null,this}toJSON(){let J=super.toJSON();J.autoClose=this.autoClose,J.curves=[];for(let Q=0,$=this.curves.length;Q<$;Q++){let Z=this.curves[Q];J.curves.push(Z.toJSON())}return J}fromJSON(J){super.fromJSON(J),this.autoClose=J.autoClose,this.curves=[];for(let Q=0,$=J.curves.length;Q<$;Q++){let Z=J.curves[Q];this.curves.push(new ZQ[Z.type]().fromJSON(Z))}return this.cacheLengths=null,this}}class d7 extends z${constructor(J){super();if(this.type="Path",this.currentPoint=new Y0,J)this.setFromPoints(J)}setFromPoints(J){this.moveTo(J[0].x,J[0].y);for(let Q=1,$=J.length;Q<$;Q++)this.lineTo(J[Q].x,J[Q].y);return this}moveTo(J,Q){return this.currentPoint.set(J,Q),this}lineTo(J,Q){let $=new D6(this.currentPoint.clone(),new Y0(J,Q));return this.curves.push($),this.currentPoint.set(J,Q),this}quadraticCurveTo(J,Q,$,Z){let K=new O6(this.currentPoint.clone(),new Y0(J,Q),new Y0($,Z));return this.curves.push(K),this.currentPoint.set($,Z),this}bezierCurveTo(J,Q,$,Z,K,W){let H=new F6(this.currentPoint.clone(),new Y0(J,Q),new Y0($,Z),new Y0(K,W));return this.curves.push(H),this.currentPoint.set(K,W),this}splineThru(J){let Q=[this.currentPoint.clone()].concat(J),$=new R6(Q);return this.curves.push($),this.currentPoint.copy(J[J.length-1]),this}arc(J,Q,$,Z,K,W){let H=this.currentPoint.x,Y=this.currentPoint.y;return this.absarc(J+H,Q+Y,$,Z,K,W),this}absarc(J,Q,$,Z,K,W){return this.absellipse(J,Q,$,$,Z,K,W),this}ellipse(J,Q,$,Z,K,W,H,Y){let X=this.currentPoint.x,U=this.currentPoint.y;return this.absellipse(J+X,Q+U,$,Z,K,W,H,Y),this}absellipse(J,Q,$,Z,K,W,H,Y){let X=new Z7(J,Q,$,Z,K,W,H,Y);if(this.curves.length>0){let N=X.getPoint(0);if(!N.equals(this.currentPoint))this.lineTo(N.x,N.y)}this.curves.push(X);let U=X.getPoint(1);return this.currentPoint.copy(U),this}copy(J){return super.copy(J),this.currentPoint.copy(J.currentPoint),this}toJSON(){let J=super.toJSON();return J.currentPoint=this.currentPoint.toArray(),J}fromJSON(J){return super.fromJSON(J),this.currentPoint.fromArray(J.currentPoint),this}}class K7 extends d7{constructor(J){super(J);this.uuid=j8(),this.type="Shape",this.holes=[]}getPointsHoles(J){let Q=[];for(let $=0,Z=this.holes.length;$<Z;$++)Q[$]=this.holes[$].getPoints(J);return Q}extractPoints(J){return{shape:this.getPoints(J),holes:this.getPointsHoles(J)}}copy(J){super.copy(J),this.holes=[];for(let Q=0,$=J.holes.length;Q<$;Q++){let Z=J.holes[Q];this.holes.push(Z.clone())}return this}toJSON(){let J=super.toJSON();J.uuid=this.uuid,J.holes=[];for(let Q=0,$=this.holes.length;Q<$;Q++){let Z=this.holes[Q];J.holes.push(Z.toJSON())}return J}fromJSON(J){super.fromJSON(J),this.uuid=J.uuid,this.holes=[];for(let Q=0,$=J.holes.length;Q<$;Q++){let Z=J.holes[Q];this.holes.push(new d7().fromJSON(Z))}return this}}function vH(J,Q,$=2){let Z=Q&&Q.length,K=Z?Q[0]*$:J.length,W=nK(J,0,K,$,!0),H=[];if(!W||W.next===W.prev)return H;let Y,X,U;if(Z)W=gH(J,Q,W,$);if(J.length>80*$){Y=J[0],X=J[1];let N=Y,E=X;for(let G=$;G<K;G+=$){let D=J[G],R=J[G+1];if(D<Y)Y=D;if(R<X)X=R;if(D>N)N=D;if(R>E)E=R}U=Math.max(N-Y,E-X),U=U!==0?32767/U:0}return n8(W,H,$,Y,X,U,0),H}function nK(J,Q,$,Z,K){let W;if(K===aH(J,Q,$,Z)>0)for(let H=Q;H<$;H+=Z)W=jZ(H/Z|0,J[H],J[H+1],W);else for(let H=$-Z;H>=Q;H-=Z)W=jZ(H/Z|0,J[H],J[H+1],W);if(W&&_8(W,W.next))i8(W),W=W.next;return W}function e9(J,Q){if(!J)return J;if(!Q)Q=J;let $=J,Z;do if(Z=!1,!$.steiner&&(_8($,$.next)||FJ($.prev,$,$.next)===0)){if(i8($),$=Q=$.prev,$===$.next)break;Z=!0}else $=$.next;while(Z||$!==Q);return Q}function n8(J,Q,$,Z,K,W,H){if(!J)return;if(!H&&W)uH(J,Z,K,W);let Y=J;while(J.prev!==J.next){let{prev:X,next:U}=J;if(W?hH(J,Z,K,W):fH(J)){Q.push(X.i,J.i,U.i),i8(J),J=U.next,Y=U.next;continue}if(J=U,J===Y){if(!H)n8(e9(J),Q,$,Z,K,W,1);else if(H===1)J=bH(e9(J),Q),n8(J,Q,$,Z,K,W,2);else if(H===2)xH(J,Q,$,Z,K,W);break}}}function fH(J){let Q=J.prev,$=J,Z=J.next;if(FJ(Q,$,Z)>=0)return!1;let K=Q.x,W=$.x,H=Z.x,Y=Q.y,X=$.y,U=Z.y,N=Math.min(K,W,H),E=Math.min(Y,X,U),G=Math.max(K,W,H),D=Math.max(Y,X,U),R=Z.next;while(R!==Q){if(R.x>=N&&R.x<=G&&R.y>=E&&R.y<=D&&m8(K,Y,W,X,H,U,R.x,R.y)&&FJ(R.prev,R,R.next)>=0)return!1;R=R.next}return!0}function hH(J,Q,$,Z){let K=J.prev,W=J,H=J.next;if(FJ(K,W,H)>=0)return!1;let Y=K.x,X=W.x,U=H.x,N=K.y,E=W.y,G=H.y,D=Math.min(Y,X,U),R=Math.min(N,E,G),k=Math.max(Y,X,U),F=Math.max(N,E,G),q=KQ(D,R,Q,$,Z),z=KQ(k,F,Q,$,Z),B=J.prevZ,V=J.nextZ;while(B&&B.z>=q&&V&&V.z<=z){if(B.x>=D&&B.x<=k&&B.y>=R&&B.y<=F&&B!==K&&B!==H&&m8(Y,N,X,E,U,G,B.x,B.y)&&FJ(B.prev,B,B.next)>=0)return!1;if(B=B.prevZ,V.x>=D&&V.x<=k&&V.y>=R&&V.y<=F&&V!==K&&V!==H&&m8(Y,N,X,E,U,G,V.x,V.y)&&FJ(V.prev,V,V.next)>=0)return!1;V=V.nextZ}while(B&&B.z>=q){if(B.x>=D&&B.x<=k&&B.y>=R&&B.y<=F&&B!==K&&B!==H&&m8(Y,N,X,E,U,G,B.x,B.y)&&FJ(B.prev,B,B.next)>=0)return!1;B=B.prevZ}while(V&&V.z<=z){if(V.x>=D&&V.x<=k&&V.y>=R&&V.y<=F&&V!==K&&V!==H&&m8(Y,N,X,E,U,G,V.x,V.y)&&FJ(V.prev,V,V.next)>=0)return!1;V=V.nextZ}return!0}function bH(J,Q){let $=J;do{let Z=$.prev,K=$.next.next;if(!_8(Z,K)&&iK(Z,$,$.next,K)&&s8(Z,K)&&s8(K,Z))Q.push(Z.i,$.i,K.i),i8($),i8($.next),$=J=K;$=$.next}while($!==J);return e9($)}function xH(J,Q,$,Z,K,W){let H=J;do{let Y=H.next.next;while(Y!==H.prev){if(H.i!==Y.i&&sH(H,Y)){let X=oK(H,Y);H=e9(H,H.next),X=e9(X,X.next),n8(H,Q,$,Z,K,W,0),n8(X,Q,$,Z,K,W,0);return}Y=Y.next}H=H.next}while(H!==J)}function gH(J,Q,$,Z){let K=[];for(let W=0,H=Q.length;W<H;W++){let Y=Q[W]*Z,X=W<H-1?Q[W+1]*Z:J.length,U=nK(J,Y,X,Z,!1);if(U===U.next)U.steiner=!0;K.push(nH(U))}K.sort(pH);for(let W=0;W<K.length;W++)$=mH(K[W],$);return $}function pH(J,Q){let $=J.x-Q.x;if($===0){if($=J.y-Q.y,$===0){let Z=(J.next.y-J.y)/(J.next.x-J.x),K=(Q.next.y-Q.y)/(Q.next.x-Q.x);$=Z-K}}return $}function mH(J,Q){let $=lH(J,Q);if(!$)return Q;let Z=oK($,J);return e9(Z,Z.next),e9($,$.next)}function lH(J,Q){let $=Q,Z=J.x,K=J.y,W=-1/0,H;if(_8(J,$))return $;do{if(_8(J,$.next))return $.next;else if(K<=$.y&&K>=$.next.y&&$.next.y!==$.y){let E=$.x+(K-$.y)*($.next.x-$.x)/($.next.y-$.y);if(E<=Z&&E>W){if(W=E,H=$.x<$.next.x?$:$.next,E===Z)return H}}$=$.next}while($!==Q);if(!H)return null;let Y=H,X=H.x,U=H.y,N=1/0;$=H;do{if(Z>=$.x&&$.x>=X&&Z!==$.x&&sK(K<U?Z:W,K,X,U,K<U?W:Z,K,$.x,$.y)){let E=Math.abs(K-$.y)/(Z-$.x);if(s8($,J)&&(E<N||E===N&&($.x>H.x||$.x===H.x&&dH(H,$))))H=$,N=E}$=$.next}while($!==Y);return H}function dH(J,Q){return FJ(J.prev,J,Q.prev)<0&&FJ(Q.next,J,J.next)<0}function uH(J,Q,$,Z){let K=J;do{if(K.z===0)K.z=KQ(K.x,K.y,Q,$,Z);K.prevZ=K.prev,K.nextZ=K.next,K=K.next}while(K!==J);K.prevZ.nextZ=null,K.prevZ=null,cH(K)}function cH(J){let Q,$=1;do{let Z=J,K;J=null;let W=null;Q=0;while(Z){Q++;let H=Z,Y=0;for(let U=0;U<$;U++)if(Y++,H=H.nextZ,!H)break;let X=$;while(Y>0||X>0&&H){if(Y!==0&&(X===0||!H||Z.z<=H.z))K=Z,Z=Z.nextZ,Y--;else K=H,H=H.nextZ,X--;if(W)W.nextZ=K;else J=K;K.prevZ=W,W=K}Z=H}W.nextZ=null,$*=2}while(Q>1);return J}function KQ(J,Q,$,Z,K){return J=(J-$)*K|0,Q=(Q-Z)*K|0,J=(J|J<<8)&16711935,J=(J|J<<4)&252645135,J=(J|J<<2)&858993459,J=(J|J<<1)&1431655765,Q=(Q|Q<<8)&16711935,Q=(Q|Q<<4)&252645135,Q=(Q|Q<<2)&858993459,Q=(Q|Q<<1)&1431655765,J|Q<<1}function nH(J){let Q=J,$=J;do{if(Q.x<$.x||Q.x===$.x&&Q.y<$.y)$=Q;Q=Q.next}while(Q!==J);return $}function sK(J,Q,$,Z,K,W,H,Y){return(K-H)*(Q-Y)>=(J-H)*(W-Y)&&(J-H)*(Z-Y)>=($-H)*(Q-Y)&&($-H)*(W-Y)>=(K-H)*(Z-Y)}function m8(J,Q,$,Z,K,W,H,Y){return!(J===H&&Q===Y)&&sK(J,Q,$,Z,K,W,H,Y)}function sH(J,Q){return J.next.i!==Q.i&&J.prev.i!==Q.i&&!iH(J,Q)&&(s8(J,Q)&&s8(Q,J)&&oH(J,Q)&&(FJ(J.prev,J,Q.prev)||FJ(J,Q.prev,Q))||_8(J,Q)&&FJ(J.prev,J,J.next)>0&&FJ(Q.prev,Q,Q.next)>0)}function FJ(J,Q,$){return(Q.y-J.y)*($.x-Q.x)-(Q.x-J.x)*($.y-Q.y)}function _8(J,Q){return J.x===Q.x&&J.y===Q.y}function iK(J,Q,$,Z){let K=h7(FJ(J,Q,$)),W=h7(FJ(J,Q,Z)),H=h7(FJ($,Z,J)),Y=h7(FJ($,Z,Q));if(K!==W&&H!==Y)return!0;if(K===0&&f7(J,$,Q))return!0;if(W===0&&f7(J,Z,Q))return!0;if(H===0&&f7($,J,Z))return!0;if(Y===0&&f7($,Q,Z))return!0;return!1}function f7(J,Q,$){return Q.x<=Math.max(J.x,$.x)&&Q.x>=Math.min(J.x,$.x)&&Q.y<=Math.max(J.y,$.y)&&Q.y>=Math.min(J.y,$.y)}function h7(J){return J>0?1:J<0?-1:0}function iH(J,Q){let $=J;do{if($.i!==J.i&&$.next.i!==J.i&&$.i!==Q.i&&$.next.i!==Q.i&&iK($,$.next,J,Q))return!0;$=$.next}while($!==J);return!1}function s8(J,Q){return FJ(J.prev,J,J.next)<0?FJ(J,Q,J.next)>=0&&FJ(J,J.prev,Q)>=0:FJ(J,Q,J.prev)<0||FJ(J,J.next,Q)<0}function oH(J,Q){let $=J,Z=!1,K=(J.x+Q.x)/2,W=(J.y+Q.y)/2;do{if($.y>W!==$.next.y>W&&$.next.y!==$.y&&K<($.next.x-$.x)*(W-$.y)/($.next.y-$.y)+$.x)Z=!Z;$=$.next}while($!==J);return Z}function oK(J,Q){let $=WQ(J.i,J.x,J.y),Z=WQ(Q.i,Q.x,Q.y),K=J.next,W=Q.prev;return J.next=Q,Q.prev=J,$.next=K,K.prev=$,Z.next=$,$.prev=Z,W.next=Z,Z.prev=W,Z}function jZ(J,Q,$,Z){let K=WQ(J,Q,$);if(!Z)K.prev=K,K.next=K;else K.next=Z.next,K.prev=Z,Z.next.prev=K,Z.next=K;return K}function i8(J){if(J.next.prev=J.prev,J.prev.next=J.next,J.prevZ)J.prevZ.nextZ=J.nextZ;if(J.nextZ)J.nextZ.prevZ=J.prevZ}function WQ(J,Q,$){return{i:J,x:Q,y:$,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function aH(J,Q,$,Z){let K=0;for(let W=Q,H=$-Z;W<$;W+=Z)K+=(J[H]-J[W])*(J[W+1]+J[H+1]),H=W;return K}class aK{static triangulate(J,Q,$=2){return vH(J,Q,$)}}class r9{static area(J){let Q=J.length,$=0;for(let Z=Q-1,K=0;K<Q;Z=K++)$+=J[Z].x*J[K].y-J[K].x*J[Z].y;return $*0.5}static isClockWise(J){return r9.area(J)<0}static triangulateShape(J,Q){let $=[],Z=[],K=[];yZ(J),vZ($,J);let W=J.length;Q.forEach(yZ);for(let Y=0;Y<Q.length;Y++)Z.push(W),W+=Q[Y].length,vZ($,Q[Y]);let H=aK.triangulate($,Z);for(let Y=0;Y<H.length;Y+=3)K.push(H.slice(Y,Y+3));return K}}function yZ(J){let Q=J.length;if(Q>2&&J[Q-1].equals(J[0]))J.pop()}function vZ(J,Q){for(let $=0;$<Q.length;$++)J.push(Q[$].x),J.push(Q[$].y)}class W7 extends vJ{constructor(J=new K7([new Y0(0.5,0.5),new Y0(-0.5,0.5),new Y0(-0.5,-0.5),new Y0(0.5,-0.5)]),Q={}){super();this.type="ExtrudeGeometry",this.parameters={shapes:J,options:Q},J=Array.isArray(J)?J:[J];let $=this,Z=[],K=[];for(let H=0,Y=J.length;H<Y;H++){let X=J[H];W(X)}this.setAttribute("position",new HJ(Z,3)),this.setAttribute("uv",new HJ(K,2)),this.computeVertexNormals();function W(H){let Y=[],X=Q.curveSegments!==void 0?Q.curveSegments:12,U=Q.steps!==void 0?Q.steps:1,N=Q.depth!==void 0?Q.depth:1,E=Q.bevelEnabled!==void 0?Q.bevelEnabled:!0,G=Q.bevelThickness!==void 0?Q.bevelThickness:0.2,D=Q.bevelSize!==void 0?Q.bevelSize:G-0.1,R=Q.bevelOffset!==void 0?Q.bevelOffset:0,k=Q.bevelSegments!==void 0?Q.bevelSegments:3,F=Q.extrudePath,q=Q.UVGenerator!==void 0?Q.UVGenerator:rH,z,B=!1,V,_,C,O;if(F){z=F.getSpacedPoints(U),B=!0,E=!1;let t=F.isCatmullRomCurve3?F.closed:!1;V=F.computeFrenetFrames(U,t),_=new j,C=new j,O=new j}if(!E)k=0,G=0,D=0,R=0;let I=H.extractPoints(X),P=I.shape,f=I.holes;if(!r9.isClockWise(P)){P=P.reverse();for(let t=0,W0=f.length;t<W0;t++){let U0=f[t];if(r9.isClockWise(U0))f[t]=U0.reverse()}}function p(t){let z0=t[0];for(let V0=1;V0<=t.length;V0++){let h0=V0%t.length,S0=t[h0],i0=S0.x-z0.x,a0=S0.y-z0.y,KJ=i0*i0+a0*a0,v=Math.max(Math.abs(S0.x),Math.abs(S0.y),Math.abs(z0.x),Math.abs(z0.y)),LJ=0.000000000000000000010000000000000001*v*v;if(KJ<=LJ){t.splice(h0,1),V0--;continue}z0=S0}}p(P),f.forEach(p);let a=f.length,w=P;for(let t=0;t<a;t++){let W0=f[t];P=P.concat(W0)}function c(t,W0,U0){if(!W0)g0("ExtrudeGeometry: vec does not exist");return t.clone().addScaledVector(W0,U0)}let n=P.length;function x(t,W0,U0){let z0,V0,h0,S0=t.x-W0.x,i0=t.y-W0.y,a0=U0.x-t.x,KJ=U0.y-t.y,v=S0*S0+i0*i0,LJ=S0*KJ-i0*a0;if(Math.abs(LJ)>Number.EPSILON){let d0=Math.sqrt(v),OJ=Math.sqrt(a0*a0+KJ*KJ),D0=W0.x-i0/d0,YJ=W0.y+S0/d0,b0=U0.x-KJ/OJ,p0=U0.y+a0/OJ,VJ=((b0-D0)*KJ-(p0-YJ)*a0)/(S0*KJ-i0*a0);z0=D0+S0*VJ-t.x,V0=YJ+i0*VJ-t.y;let A=z0*z0+V0*V0;if(A<=2)return new Y0(z0,V0);else h0=Math.sqrt(A/2)}else{let d0=!1;if(S0>Number.EPSILON){if(a0>Number.EPSILON)d0=!0}else if(S0<-Number.EPSILON){if(a0<-Number.EPSILON)d0=!0}else if(Math.sign(i0)===Math.sign(KJ))d0=!0;if(d0)z0=-i0,V0=S0,h0=Math.sqrt(v);else z0=S0,V0=i0,h0=Math.sqrt(v/2)}return new Y0(z0/h0,V0/h0)}let K0=[];for(let t=0,W0=w.length,U0=W0-1,z0=t+1;t<W0;t++,U0++,z0++){if(U0===W0)U0=0;if(z0===W0)z0=0;K0[t]=x(w[t],w[U0],w[z0])}let d=[],r,Q0=K0.concat();for(let t=0,W0=a;t<W0;t++){let U0=f[t];r=[];for(let z0=0,V0=U0.length,h0=V0-1,S0=z0+1;z0<V0;z0++,h0++,S0++){if(h0===V0)h0=0;if(S0===V0)S0=0;r[z0]=x(U0[z0],U0[h0],U0[S0])}d.push(r),Q0=Q0.concat(r)}let B0;if(k===0)B0=r9.triangulateShape(w,f);else{let t=[],W0=[];for(let U0=0;U0<k;U0++){let z0=U0/k,V0=G*Math.cos(z0*Math.PI/2),h0=D*Math.sin(z0*Math.PI/2)+R;for(let S0=0,i0=w.length;S0<i0;S0++){let a0=c(w[S0],K0[S0],h0);if(L0(a0.x,a0.y,-V0),z0===0)t.push(a0)}for(let S0=0,i0=a;S0<i0;S0++){let a0=f[S0];r=d[S0];let KJ=[];for(let v=0,LJ=a0.length;v<LJ;v++){let d0=c(a0[v],r[v],h0);if(L0(d0.x,d0.y,-V0),z0===0)KJ.push(d0)}if(z0===0)W0.push(KJ)}}B0=r9.triangulateShape(t,W0)}let i=B0.length,$0=D+R;for(let t=0;t<n;t++){let W0=E?c(P[t],Q0[t],$0):P[t];if(!B)L0(W0.x,W0.y,0);else C.copy(V.normals[0]).multiplyScalar(W0.x),_.copy(V.binormals[0]).multiplyScalar(W0.y),O.copy(z[0]).add(C).add(_),L0(O.x,O.y,O.z)}for(let t=1;t<=U;t++)for(let W0=0;W0<n;W0++){let U0=E?c(P[W0],Q0[W0],$0):P[W0];if(!B)L0(U0.x,U0.y,N/U*t);else C.copy(V.normals[t]).multiplyScalar(U0.x),_.copy(V.binormals[t]).multiplyScalar(U0.y),O.copy(z[t]).add(C).add(_),L0(O.x,O.y,O.z)}for(let t=k-1;t>=0;t--){let W0=t/k,U0=G*Math.cos(W0*Math.PI/2),z0=D*Math.sin(W0*Math.PI/2)+R;for(let V0=0,h0=w.length;V0<h0;V0++){let S0=c(w[V0],K0[V0],z0);L0(S0.x,S0.y,N+U0)}for(let V0=0,h0=f.length;V0<h0;V0++){let S0=f[V0];r=d[V0];for(let i0=0,a0=S0.length;i0<a0;i0++){let KJ=c(S0[i0],r[i0],z0);if(!B)L0(KJ.x,KJ.y,N+U0);else L0(KJ.x,KJ.y+z[U-1].y,z[U-1].x+U0)}}}I0(),y0();function I0(){let t=Z.length/3;if(E){let W0=0,U0=n*W0;for(let z0=0;z0<i;z0++){let V0=B0[z0];$J(V0[2]+U0,V0[1]+U0,V0[0]+U0)}W0=U+k*2,U0=n*W0;for(let z0=0;z0<i;z0++){let V0=B0[z0];$J(V0[0]+U0,V0[1]+U0,V0[2]+U0)}}else{for(let W0=0;W0<i;W0++){let U0=B0[W0];$J(U0[2],U0[1],U0[0])}for(let W0=0;W0<i;W0++){let U0=B0[W0];$J(U0[0]+n*U,U0[1]+n*U,U0[2]+n*U)}}$.addGroup(t,Z.length/3-t,0)}function y0(){let t=Z.length/3,W0=0;v0(w,W0),W0+=w.length;for(let U0=0,z0=f.length;U0<z0;U0++){let V0=f[U0];v0(V0,W0),W0+=V0.length}$.addGroup(t,Z.length/3-t,1)}function v0(t,W0){let U0=t.length;while(--U0>=0){let z0=U0,V0=U0-1;if(V0<0)V0=t.length-1;for(let h0=0,S0=U+k*2;h0<S0;h0++){let i0=n*h0,a0=n*(h0+1),KJ=W0+z0+i0,v=W0+V0+i0,LJ=W0+V0+a0,d0=W0+z0+a0;c0(KJ,v,LJ,d0)}}}function L0(t,W0,U0){Y.push(t),Y.push(W0),Y.push(U0)}function $J(t,W0,U0){x0(t),x0(W0),x0(U0);let z0=Z.length/3,V0=q.generateTopUV($,Z,z0-3,z0-2,z0-1);QJ(V0[0]),QJ(V0[1]),QJ(V0[2])}function c0(t,W0,U0,z0){x0(t),x0(W0),x0(z0),x0(W0),x0(U0),x0(z0);let V0=Z.length/3,h0=q.generateSideWallUV($,Z,V0-6,V0-3,V0-2,V0-1);QJ(h0[0]),QJ(h0[1]),QJ(h0[3]),QJ(h0[1]),QJ(h0[2]),QJ(h0[3])}function x0(t){Z.push(Y[t*3+0]),Z.push(Y[t*3+1]),Z.push(Y[t*3+2])}function QJ(t){K.push(t.x),K.push(t.y)}}}copy(J){return super.copy(J),this.parameters=Object.assign({},J.parameters),this}toJSON(){let J=super.toJSON(),Q=this.parameters.shapes,$=this.parameters.options;return tH(Q,$,J)}static fromJSON(J,Q){let $=[];for(let K=0,W=J.shapes.length;K<W;K++){let H=Q[J.shapes[K]];$.push(H)}let Z=J.options.extrudePath;if(Z!==void 0)J.options.extrudePath=new ZQ[Z.type]().fromJSON(Z);return new W7($,J.options)}}var rH={generateTopUV:function(J,Q,$,Z,K){let W=Q[$*3],H=Q[$*3+1],Y=Q[Z*3],X=Q[Z*3+1],U=Q[K*3],N=Q[K*3+1];return[new Y0(W,H),new Y0(Y,X),new Y0(U,N)]},generateSideWallUV:function(J,Q,$,Z,K,W){let H=Q[$*3],Y=Q[$*3+1],X=Q[$*3+2],U=Q[Z*3],N=Q[Z*3+1],E=Q[Z*3+2],G=Q[K*3],D=Q[K*3+1],R=Q[K*3+2],k=Q[W*3],F=Q[W*3+1],q=Q[W*3+2];if(Math.abs(Y-N)<Math.abs(H-U))return[new Y0(H,1-X),new Y0(U,1-E),new Y0(G,1-R),new Y0(k,1-q)];else return[new Y0(Y,1-X),new Y0(N,1-E),new Y0(D,1-R),new Y0(F,1-q)]}};function tH(J,Q,$){if($.shapes=[],Array.isArray(J))for(let Z=0,K=J.length;Z<K;Z++){let W=J[Z];$.shapes.push(W.uuid)}else $.shapes.push(J.uuid);if($.options=Object.assign({},Q),Q.extrudePath!==void 0)$.options.extrudePath=Q.extrudePath.toJSON();return $}class H7 extends q6{constructor(J=1,Q=0){let $=(1+Math.sqrt(5))/2,Z=[-1,$,0,1,$,0,-1,-$,0,1,-$,0,0,-1,$,0,1,$,0,-1,-$,0,1,-$,$,0,-1,$,0,1,-$,0,-1,-$,0,1],K=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(Z,K,J,Q);this.type="IcosahedronGeometry",this.parameters={radius:J,detail:Q}}static fromJSON(J){return new H7(J.radius,J.detail)}}class I$ extends vJ{constructor(J=[new Y0(0,-0.5),new Y0(0.5,0),new Y0(0,0.5)],Q=12,$=0,Z=Math.PI*2){super();this.type="LatheGeometry",this.parameters={points:J,segments:Q,phiStart:$,phiLength:Z},Q=Math.floor(Q),Z=n0(Z,0,Math.PI*2);let K=[],W=[],H=[],Y=[],X=[],U=1/Q,N=new j,E=new Y0,G=new j,D=new j,R=new j,k=0,F=0;for(let q=0;q<=J.length-1;q++)switch(q){case 0:k=J[q+1].x-J[q].x,F=J[q+1].y-J[q].y,G.x=F*1,G.y=-k,G.z=F*0,R.copy(G),G.normalize(),Y.push(G.x,G.y,G.z);break;case J.length-1:R.normalize(),Y.push(R.x,R.y,R.z);break;default:k=J[q+1].x-J[q].x,F=J[q+1].y-J[q].y,G.x=F*1,G.y=-k,G.z=F*0,D.copy(G),G.x+=R.x,G.y+=R.y,G.z+=R.z,G.normalize(),Y.push(G.x,G.y,G.z),R.copy(D)}for(let q=0;q<=Q;q++){let z=$+q*U*Z,B=Math.sin(z),V=Math.cos(z);for(let _=0;_<=J.length-1;_++){N.x=J[_].x*B,N.y=J[_].y,N.z=J[_].x*V,W.push(N.x,N.y,N.z),E.x=q/Q,E.y=_/(J.length-1),H.push(E.x,E.y);let C=Y[3*_+0]*B,O=Y[3*_+1],I=Y[3*_+0]*V;X.push(C,O,I)}}for(let q=0;q<Q;q++)for(let z=0;z<J.length-1;z++){let B=z+q*J.length,V=B,_=B+J.length,C=B+J.length+1,O=B+1;K.push(V,_,O),K.push(C,O,_)}this.setIndex(K),this.setAttribute("position",new HJ(W,3)),this.setAttribute("uv",new HJ(H,2)),this.setAttribute("normal",new HJ(X,3))}copy(J){return super.copy(J),this.parameters=Object.assign({},J.parameters),this}static fromJSON(J){return new I$(J.points,J.segments,J.phiStart,J.phiLength)}}class W8 extends vJ{constructor(J=1,Q=1,$=1,Z=1){super();this.type="PlaneGeometry",this.parameters={width:J,height:Q,widthSegments:$,heightSegments:Z};let K=J/2,W=Q/2,H=Math.floor($),Y=Math.floor(Z),X=H+1,U=Y+1,N=J/H,E=Q/Y,G=[],D=[],R=[],k=[];for(let F=0;F<U;F++){let q=F*E-W;for(let z=0;z<X;z++){let B=z*N-K;D.push(B,-q,0),R.push(0,0,1),k.push(z/H),k.push(1-F/Y)}}for(let F=0;F<Y;F++)for(let q=0;q<H;q++){let z=q+X*F,B=q+X*(F+1),V=q+1+X*(F+1),_=q+1+X*F;G.push(z,B,_),G.push(B,V,_)}this.setIndex(G),this.setAttribute("position",new HJ(D,3)),this.setAttribute("normal",new HJ(R,3)),this.setAttribute("uv",new HJ(k,2))}copy(J){return super.copy(J),this.parameters=Object.assign({},J.parameters),this}static fromJSON(J){return new W8(J.width,J.height,J.widthSegments,J.heightSegments)}}class A$ extends vJ{constructor(J=1,Q=32,$=16,Z=0,K=Math.PI*2,W=0,H=Math.PI){super();this.type="SphereGeometry",this.parameters={radius:J,widthSegments:Q,heightSegments:$,phiStart:Z,phiLength:K,thetaStart:W,thetaLength:H},Q=Math.max(3,Math.floor(Q)),$=Math.max(2,Math.floor($));let Y=Math.min(W+H,Math.PI),X=0,U=[],N=new j,E=new j,G=[],D=[],R=[],k=[];for(let F=0;F<=$;F++){let q=[],z=F/$,B=W+z*H,V=J*Math.cos(B),_=Math.sqrt(J*J-V*V),C=0;if(F===0&&W===0)C=0.5/Q;else if(F===$&&Y===Math.PI)C=-0.5/Q;for(let O=0;O<=Q;O++){let I=O/Q,P=Z+I*K;N.x=-_*Math.cos(P),N.y=V,N.z=_*Math.sin(P),D.push(N.x,N.y,N.z),E.copy(N).normalize(),R.push(E.x,E.y,E.z),k.push(I+C,1-z),q.push(X++)}U.push(q)}for(let F=0;F<$;F++)for(let q=0;q<Q;q++){let z=U[F][q+1],B=U[F][q],V=U[F+1][q],_=U[F+1][q+1];if(F!==0||W>0)G.push(z,B,_);if(F!==$-1||Y<Math.PI)G.push(B,V,_)}this.setIndex(G),this.setAttribute("position",new HJ(D,3)),this.setAttribute("normal",new HJ(R,3)),this.setAttribute("uv",new HJ(k,2))}copy(J){return super.copy(J),this.parameters=Object.assign({},J.parameters),this}static fromJSON(J){return new A$(J.radius,J.widthSegments,J.heightSegments,J.phiStart,J.phiLength,J.thetaStart,J.thetaLength)}}class _$ extends vJ{constructor(J=1,Q=0.4,$=12,Z=48,K=Math.PI*2,W=0,H=Math.PI*2){super();this.type="TorusGeometry",this.parameters={radius:J,tube:Q,radialSegments:$,tubularSegments:Z,arc:K,thetaStart:W,thetaLength:H},$=Math.floor($),Z=Math.floor(Z);let Y=[],X=[],U=[],N=[],E=new j,G=new j,D=new j;for(let R=0;R<=$;R++){let k=W+R/$*H;for(let F=0;F<=Z;F++){let q=F/Z*K;G.x=(J+Q*Math.cos(k))*Math.cos(q),G.y=(J+Q*Math.cos(k))*Math.sin(q),G.z=Q*Math.sin(k),X.push(G.x,G.y,G.z),E.x=J*Math.cos(q),E.y=J*Math.sin(q),D.subVectors(G,E).normalize(),U.push(D.x,D.y,D.z),N.push(F/Z),N.push(R/$)}}for(let R=1;R<=$;R++)for(let k=1;k<=Z;k++){let F=(Z+1)*R+k-1,q=(Z+1)*(R-1)+k-1,z=(Z+1)*(R-1)+k,B=(Z+1)*R+k;Y.push(F,q,B),Y.push(q,z,B)}this.setIndex(Y),this.setAttribute("position",new HJ(X,3)),this.setAttribute("normal",new HJ(U,3)),this.setAttribute("uv",new HJ(N,2))}copy(J){return super.copy(J),this.parameters=Object.assign({},J.parameters),this}static fromJSON(J){return new _$(J.radius,J.tube,J.radialSegments,J.tubularSegments,J.arc,J.thetaStart,J.thetaLength)}}function H8(J){let Q={};for(let $ in J){Q[$]={};for(let Z in J[$]){let K=J[$][Z];if(fZ(K))if(K.isRenderTargetTexture)T0("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),Q[$][Z]=null;else Q[$][Z]=K.clone();else if(Array.isArray(K))if(fZ(K[0])){let W=[];for(let H=0,Y=K.length;H<Y;H++)W[H]=K[H].clone();Q[$][Z]=W}else Q[$][Z]=K.slice();else Q[$][Z]=K}}return Q}function fJ(J){let Q={};for(let $=0;$<J.length;$++){let Z=H8(J[$]);for(let K in Z)Q[K]=Z[K]}return Q}function fZ(J){return J&&(J.isColor||J.isMatrix3||J.isMatrix4||J.isVector2||J.isVector3||J.isVector4||J.isTexture||J.isQuaternion)}function eH(J){let Q=[];for(let $=0;$<J.length;$++)Q.push(J[$].clone());return Q}function C$(J){let Q=J.getRenderTarget();if(Q===null)return J.outputColorSpace;if(Q.isXRRenderTarget===!0)return Q.texture.colorSpace;return e0.workingColorSpace}var rK={clone:H8,merge:fJ},JY=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,QY=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class A9 extends b9{constructor(J){super();if(this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=JY,this.fragmentShader=QY,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,J!==void 0)this.setValues(J)}copy(J){return super.copy(J),this.fragmentShader=J.fragmentShader,this.vertexShader=J.vertexShader,this.uniforms=H8(J.uniforms),this.uniformsGroups=eH(J.uniformsGroups),this.defines=Object.assign({},J.defines),this.wireframe=J.wireframe,this.wireframeLinewidth=J.wireframeLinewidth,this.fog=J.fog,this.lights=J.lights,this.clipping=J.clipping,this.extensions=Object.assign({},J.extensions),this.glslVersion=J.glslVersion,this.defaultAttributeValues=Object.assign({},J.defaultAttributeValues),this.index0AttributeName=J.index0AttributeName,this.uniformsNeedUpdate=J.uniformsNeedUpdate,this}toJSON(J){let Q=super.toJSON(J);Q.glslVersion=this.glslVersion,Q.uniforms={};for(let Z in this.uniforms){let W=this.uniforms[Z].value;if(W&&W.isTexture)Q.uniforms[Z]={type:"t",value:W.toJSON(J).uuid};else if(W&&W.isColor)Q.uniforms[Z]={type:"c",value:W.getHex()};else if(W&&W.isVector2)Q.uniforms[Z]={type:"v2",value:W.toArray()};else if(W&&W.isVector3)Q.uniforms[Z]={type:"v3",value:W.toArray()};else if(W&&W.isVector4)Q.uniforms[Z]={type:"v4",value:W.toArray()};else if(W&&W.isMatrix3)Q.uniforms[Z]={type:"m3",value:W.toArray()};else if(W&&W.isMatrix4)Q.uniforms[Z]={type:"m4",value:W.toArray()};else Q.uniforms[Z]={value:W}}if(Object.keys(this.defines).length>0)Q.defines=this.defines;Q.vertexShader=this.vertexShader,Q.fragmentShader=this.fragmentShader,Q.lights=this.lights,Q.clipping=this.clipping;let $={};for(let Z in this.extensions)if(this.extensions[Z]===!0)$[Z]=!0;if(Object.keys($).length>0)Q.extensions=$;return Q}fromJSON(J,Q){if(super.fromJSON(J,Q),J.uniforms!==void 0)for(let $ in J.uniforms){let Z=J.uniforms[$];switch(this.uniforms[$]={},Z.type){case"t":this.uniforms[$].value=Q[Z.value]||null;break;case"c":this.uniforms[$].value=new o0().setHex(Z.value);break;case"v2":this.uniforms[$].value=new Y0().fromArray(Z.value);break;case"v3":this.uniforms[$].value=new j().fromArray(Z.value);break;case"v4":this.uniforms[$].value=new DJ().fromArray(Z.value);break;case"m3":this.uniforms[$].value=new m0().fromArray(Z.value);break;case"m4":this.uniforms[$].value=new JJ().fromArray(Z.value);break;default:this.uniforms[$].value=Z.value}}if(J.defines!==void 0)this.defines=J.defines;if(J.vertexShader!==void 0)this.vertexShader=J.vertexShader;if(J.fragmentShader!==void 0)this.fragmentShader=J.fragmentShader;if(J.glslVersion!==void 0)this.glslVersion=J.glslVersion;if(J.extensions!==void 0)for(let $ in J.extensions)this.extensions[$]=J.extensions[$];if(J.lights!==void 0)this.lights=J.lights;if(J.clipping!==void 0)this.clipping=J.clipping;return this}}class P$ extends A9{constructor(J){super(J);this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}}class hJ extends b9{constructor(J){super();this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new o0(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new o0(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new Y0(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new dJ,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(J)}copy(J){return super.copy(J),this.defines={STANDARD:""},this.color.copy(J.color),this.roughness=J.roughness,this.metalness=J.metalness,this.map=J.map,this.lightMap=J.lightMap,this.lightMapIntensity=J.lightMapIntensity,this.aoMap=J.aoMap,this.aoMapIntensity=J.aoMapIntensity,this.emissive.copy(J.emissive),this.emissiveMap=J.emissiveMap,this.emissiveIntensity=J.emissiveIntensity,this.bumpMap=J.bumpMap,this.bumpScale=J.bumpScale,this.normalMap=J.normalMap,this.normalMapType=J.normalMapType,this.normalScale.copy(J.normalScale),this.displacementMap=J.displacementMap,this.displacementScale=J.displacementScale,this.displacementBias=J.displacementBias,this.roughnessMap=J.roughnessMap,this.metalnessMap=J.metalnessMap,this.alphaMap=J.alphaMap,this.envMap=J.envMap,this.envMapRotation.copy(J.envMapRotation),this.envMapIntensity=J.envMapIntensity,this.wireframe=J.wireframe,this.wireframeLinewidth=J.wireframeLinewidth,this.wireframeLinecap=J.wireframeLinecap,this.wireframeLinejoin=J.wireframeLinejoin,this.flatShading=J.flatShading,this.fog=J.fog,this}}class Y7 extends b9{constructor(J){super();this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=3200,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(J)}copy(J){return super.copy(J),this.depthPacking=J.depthPacking,this.map=J.map,this.alphaMap=J.alphaMap,this.displacementMap=J.displacementMap,this.displacementScale=J.displacementScale,this.displacementBias=J.displacementBias,this.wireframe=J.wireframe,this.wireframeLinewidth=J.wireframeLinewidth,this}}class w$ extends b9{constructor(J){super();this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(J)}copy(J){return super.copy(J),this.map=J.map,this.alphaMap=J.alphaMap,this.displacementMap=J.displacementMap,this.displacementScale=J.displacementScale,this.displacementBias=J.displacementBias,this}}function V8(J,Q){if(!J||J.constructor===Q)return J;if(typeof Q.BYTES_PER_ELEMENT==="number")return new Q(J);return Array.prototype.slice.call(J)}function b7(J){return J!==void 0&&J.inTangents!==void 0&&J.outTangents!==void 0}class Y8{constructor(J,Q,$,Z){this.parameterPositions=J,this._cachedIndex=0,this.resultBuffer=Z!==void 0?Z:new Q.constructor($),this.sampleValues=Q,this.valueSize=$,this.settings=null,this.DefaultSettings_={}}evaluate(J){let Q=this.parameterPositions,$=this._cachedIndex,Z=Q[$],K=Q[$-1];$:{J:{let W;Q:{Z:if(!(J<Z)){for(let H=$+2;;){if(Z===void 0){if(J<K)break Z;return $=Q.length,this._cachedIndex=$,this.copySampleValue_($-1)}if($===H)break;if(K=Z,Z=Q[++$],J<Z)break J}W=Q.length;break Q}if(!(J>=K)){let H=Q[1];if(J<H)$=2,K=H;for(let Y=$-2;;){if(K===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if($===Y)break;if(Z=K,K=Q[--$-1],J>=K)break J}W=$,$=0;break Q}break $}while($<W){let H=$+W>>>1;if(J<Q[H])W=H;else $=H+1}if(Z=Q[$],K=Q[$-1],K===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(Z===void 0)return $=Q.length,this._cachedIndex=$,this.copySampleValue_($-1)}this._cachedIndex=$,this.intervalChanged_($,K,Z)}return this.interpolate_($,K,J,Z)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(J){let Q=this.resultBuffer,$=this.sampleValues,Z=this.valueSize,K=J*Z;for(let W=0;W!==Z;++W)Q[W]=$[K+W];return Q}interpolate_(){throw Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}}class T$ extends Y8{constructor(J,Q,$,Z){super(J,Q,$,Z);this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:2400,endingEnd:2400}}intervalChanged_(J,Q,$){let Z=this.parameterPositions,K=J-2,W=J+1,H=Z[K],Y=Z[W];if(H===void 0)switch(this.getSettings_().endingStart){case 2401:K=J,H=2*Q-$;break;case 2402:K=Z.length-2,H=Q+Z[K]-Z[K+1];break;default:K=J,H=$}if(Y===void 0)switch(this.getSettings_().endingEnd){case 2401:W=J,Y=2*$-Q;break;case 2402:W=1,Y=$+Z[1]-Z[0];break;default:W=J-1,Y=Q}let X=($-Q)*0.5,U=this.valueSize;this._weightPrev=X/(Q-H),this._weightNext=X/(Y-$),this._offsetPrev=K*U,this._offsetNext=W*U}interpolate_(J,Q,$,Z){let K=this.resultBuffer,W=this.sampleValues,H=this.valueSize,Y=J*H,X=Y-H,U=this._offsetPrev,N=this._offsetNext,E=this._weightPrev,G=this._weightNext,D=($-Q)/(Z-Q),R=D*D,k=R*D,F=-E*k+2*E*R-E*D,q=(1+E)*k+(-1.5-2*E)*R+(-0.5+E)*D+1,z=(-1-G)*k+(1.5+G)*R+0.5*D,B=G*k-G*R;for(let V=0;V!==H;++V)K[V]=F*W[U+V]+q*W[X+V]+z*W[Y+V]+B*W[N+V];return K}}class S$ extends Y8{constructor(J,Q,$,Z){super(J,Q,$,Z)}interpolate_(J,Q,$,Z){let K=this.resultBuffer,W=this.sampleValues,H=this.valueSize,Y=J*H,X=Y-H,U=($-Q)/(Z-Q),N=1-U;for(let E=0;E!==H;++E)K[E]=W[X+E]*N+W[Y+E]*U;return K}}class j$ extends Y8{constructor(J,Q,$,Z){super(J,Q,$,Z)}interpolate_(J){return this.copySampleValue_(J-1)}}class y$ extends Y8{interpolate_(J,Q,$,Z){let K=this.resultBuffer,W=this.sampleValues,H=this.valueSize,Y=J*H,X=Y-H,U=this.inTangents,N=this.outTangents;if(!U||!N){let D=($-Q)/(Z-Q),R=1-D;for(let k=0;k!==H;++k)K[k]=W[X+k]*R+W[Y+k]*D;return K}let E=H*2,G=J-1;for(let D=0;D!==H;++D){let R=W[X+D],k=W[Y+D],F=G*E+D*2,q=N[F],z=N[F+1],B=J*E+D*2,V=U[B],_=U[B+1],C=ZY($,Q,q,V,Z);K[D]=tK(C,R,z,_,k)}return K}}function tK(J,Q,$,Z,K){let W=1-J;return W*W*W*Q+3*W*W*J*$+3*W*J*J*Z+J*J*J*K}function $Y(J,Q,$,Z,K){let W=1-J;return 3*W*W*($-Q)+6*W*J*(Z-$)+3*J*J*(K-Z)}function ZY(J,Q,$,Z,K){let W=(J-Q)/(K-Q);for(let H=0;H<8;H++){let Y=tK(W,Q,$,Z,K)-J;if(Math.abs(Y)<0.0000000001)break;let X=$Y(W,Q,$,Z,K);if(Math.abs(X)<0.0000000001)break;W=Math.max(0,Math.min(1,W-Y/X))}return W}class rJ{constructor(J,Q,$,Z){if(J===void 0)throw Error("THREE.KeyframeTrack: track name is undefined");if(Q===void 0||Q.length===0)throw Error("THREE.KeyframeTrack: no keyframes in track named "+J);this.name=J,this.times=V8(Q,this.TimeBufferType),this.values=V8($,this.ValueBufferType),this.setInterpolation(Z||this.DefaultInterpolation)}static toJSON(J){let Q=J.constructor,$;if(Q.toJSON!==this.toJSON)$=Q.toJSON(J);else{$={name:J.name,times:V8(J.times,Array),values:V8(J.values,Array)};let Z=J.getInterpolation();if(Z!==J.DefaultInterpolation)$.interpolation=Z;if(b7(J.settings))$.settings={inTangents:V8(J.settings.inTangents,Array),outTangents:V8(J.settings.outTangents,Array)}}return $.type=J.ValueTypeName,$}InterpolantFactoryMethodDiscrete(J){return new j$(this.times,this.values,this.getValueSize(),J)}InterpolantFactoryMethodLinear(J){return new S$(this.times,this.values,this.getValueSize(),J)}InterpolantFactoryMethodSmooth(J){return new T$(this.times,this.values,this.getValueSize(),J)}InterpolantFactoryMethodBezier(J){let Q=new y$(this.times,this.values,this.getValueSize(),J);if(this.settings)Q.inTangents=this.settings.inTangents,Q.outTangents=this.settings.outTangents;return Q}setInterpolation(J){let Q;switch(J){case 2300:Q=this.InterpolantFactoryMethodDiscrete;break;case 2301:Q=this.InterpolantFactoryMethodLinear;break;case 2302:Q=this.InterpolantFactoryMethodSmooth;break;case 2303:Q=this.InterpolantFactoryMethodBezier;break}if(Q===void 0){let $="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(J!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error($);return T0("KeyframeTrack:",$),this}return this.createInterpolant=Q,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return 2300;case this.InterpolantFactoryMethodLinear:return 2301;case this.InterpolantFactoryMethodSmooth:return 2302;case this.InterpolantFactoryMethodBezier:return 2303}}getValueSize(){return this.values.length/this.times.length}shift(J){if(J!==0){let Q=this.times;for(let $=0,Z=Q.length;$!==Z;++$)Q[$]+=J;if(b7(this.settings))hZ(this.settings.inTangents,J),hZ(this.settings.outTangents,J)}return this}scale(J){if(J!==1){let Q=this.times;for(let $=0,Z=Q.length;$!==Z;++$)Q[$]*=J;if(b7(this.settings))bZ(this.settings.inTangents,J),bZ(this.settings.outTangents,J)}return this}trim(J,Q){let $=this.times,Z=$.length,K=0,W=Z-1;while(K!==Z&&$[K]<J)++K;while(W!==-1&&$[W]>Q)--W;if(++W,K!==0||W!==Z){if(K>=W)W=Math.max(W,1),K=W-1;let H=this.getValueSize();this.times=$.slice(K,W),this.values=this.values.slice(K*H,W*H)}return this}validate(){let J=!0,Q=this.getValueSize();if(Q-Math.floor(Q)!==0)g0("KeyframeTrack: Invalid value size in track.",this),J=!1;let $=this.times,Z=this.values,K=$.length;if(K===0)g0("KeyframeTrack: Track is empty.",this),J=!1;let W=null;for(let H=0;H!==K;H++){let Y=$[H];if(typeof Y==="number"&&isNaN(Y)){g0("KeyframeTrack: Time is not a valid number.",this,H,Y),J=!1;break}if(W!==null&&W>Y){g0("KeyframeTrack: Out of order keys.",this,H,Y,W),J=!1;break}W=Y}if(Z!==void 0){if(KH(Z))for(let H=0,Y=Z.length;H!==Y;++H){let X=Z[H];if(isNaN(X)){g0("KeyframeTrack: Value is not a valid number.",this,H,X),J=!1;break}}}return J}optimize(){let J=this.times.slice(),Q=this.values.slice(),$=this.getValueSize(),Z=this.getInterpolation()===2302,K=J.length-1,W=1;for(let H=1;H<K;++H){let Y=!1,X=J[H],U=J[H+1];if(X!==U&&(H!==1||X!==J[0]))if(!Z){let N=H*$,E=N-$,G=N+$;for(let D=0;D!==$;++D){let R=Q[N+D];if(R!==Q[E+D]||R!==Q[G+D]){Y=!0;break}}}else Y=!0;if(Y){if(H!==W){J[W]=J[H];let N=H*$,E=W*$;for(let G=0;G!==$;++G)Q[E+G]=Q[N+G]}++W}}if(K>0){J[W]=J[K];for(let H=K*$,Y=W*$,X=0;X!==$;++X)Q[Y+X]=Q[H+X];++W}if(W!==J.length)this.times=J.slice(0,W),this.values=Q.slice(0,W*$);else this.times=J,this.values=Q;return this}clone(){let J=this.times.slice(),Q=this.values.slice(),Z=new this.constructor(this.name,J,Q);if(Z.createInterpolant=this.createInterpolant,b7(this.settings))Z.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()};return Z}}function hZ(J,Q){for(let $=0,Z=J.length;$!==Z;$+=2)J[$]+=Q}function bZ(J,Q){for(let $=0,Z=J.length;$!==Z;$+=2)J[$]*=Q}rJ.prototype.ValueTypeName="";rJ.prototype.TimeBufferType=Float32Array;rJ.prototype.ValueBufferType=Float32Array;rJ.prototype.DefaultInterpolation=2301;class X8 extends rJ{constructor(J,Q,$){super(J,Q,$)}}X8.prototype.ValueTypeName="bool";X8.prototype.ValueBufferType=Array;X8.prototype.DefaultInterpolation=2300;X8.prototype.InterpolantFactoryMethodLinear=void 0;X8.prototype.InterpolantFactoryMethodSmooth=void 0;class v$ extends rJ{constructor(J,Q,$,Z){super(J,Q,$,Z)}}v$.prototype.ValueTypeName="color";class f$ extends rJ{constructor(J,Q,$,Z){super(J,Q,$,Z)}}f$.prototype.ValueTypeName="number";class h$ extends Y8{constructor(J,Q,$,Z){super(J,Q,$,Z)}interpolate_(J,Q,$,Z){let K=this.resultBuffer,W=this.sampleValues,H=this.valueSize,Y=($-Q)/(Z-Q),X=J*H;for(let U=X+H;X!==U;X+=4)yJ.slerpFlat(K,0,W,X-H,W,X,Y);return K}}class M6 extends rJ{constructor(J,Q,$,Z){super(J,Q,$,Z)}InterpolantFactoryMethodLinear(J){return new h$(this.times,this.values,this.getValueSize(),J)}}M6.prototype.ValueTypeName="quaternion";M6.prototype.InterpolantFactoryMethodSmooth=void 0;class U8 extends rJ{constructor(J,Q,$){super(J,Q,$)}}U8.prototype.ValueTypeName="string";U8.prototype.ValueBufferType=Array;U8.prototype.DefaultInterpolation=2300;U8.prototype.InterpolantFactoryMethodLinear=void 0;U8.prototype.InterpolantFactoryMethodSmooth=void 0;class b$ extends rJ{constructor(J,Q,$,Z){super(J,Q,$,Z)}}b$.prototype.ValueTypeName="vector";class x${constructor(J,Q,$){let Z=this,K=!1,W=0,H=0,Y=void 0,X=[];this.onStart=void 0,this.onLoad=J,this.onProgress=Q,this.onError=$,this._abortController=null,this.itemStart=function(U){if(H++,K===!1){if(Z.onStart!==void 0)Z.onStart(U,W,H)}K=!0},this.itemEnd=function(U){if(W++,Z.onProgress!==void 0)Z.onProgress(U,W,H);if(W===H){if(K=!1,Z.onLoad!==void 0)Z.onLoad()}},this.itemError=function(U){if(Z.onError!==void 0)Z.onError(U)},this.resolveURL=function(U){if(U=U.normalize("NFC"),Y)return Y(U);return U},this.setURLModifier=function(U){return Y=U,this},this.addHandler=function(U,N){return X.push(U,N),this},this.removeHandler=function(U){let N=X.indexOf(U);if(N!==-1)X.splice(N,2);return this},this.getHandler=function(U){for(let N=0,E=X.length;N<E;N+=2){let G=X[N],D=X[N+1];if(G.global)G.lastIndex=0;if(G.test(U))return D}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){if(!this._abortController)this._abortController=new AbortController;return this._abortController}}var eK=new x$;class g${constructor(J){if(this.manager=J!==void 0?J:eK,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u")__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(J,Q){let $=this;return new Promise(function(Z,K){$.load(J,Z,Q,K)})}parse(){}setCrossOrigin(J){return this.crossOrigin=J,this}setWithCredentials(J){return this.withCredentials=J,this}setPath(J){return this.path=J,this}setResourcePath(J){return this.resourcePath=J,this}setRequestHeader(J){return this.requestHeader=J,this}setPriority(J){return this.priority=J,this}setCache(J){return this.cache=J,this}abort(){return this}}g$.DEFAULT_MATERIAL_NAME="__DEFAULT";class k6 extends RJ{static registerNode(J){this.prototype._lightNode=J}constructor(J,Q=1){super();this.isLight=!0,this.type="Light",this.color=new o0(J),this.intensity=Q}copy(J,Q){return super.copy(J,Q),this.color.copy(J.color),this.intensity=J.intensity,this}toJSON(J){let Q=super.toJSON(J);return Q.object.color=this.color.getHex(),Q.object.intensity=this.intensity,Q}}class JW extends k6{constructor(J,Q,$){super(J,$);this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(RJ.DEFAULT_UP),this.updateMatrix(),this.groundColor=new o0(Q)}copy(J,Q){return super.copy(J,Q),this.groundColor.copy(J.groundColor),this}toJSON(J){let Q=super.toJSON(J);return Q.object.groundColor=this.groundColor.getHex(),Q}}var JQ=new JJ,xZ=new j,gZ=new j;class p${constructor(J){this.camera=J,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Y0(512,512),this.mapType=1009,this.map=null,this.mapPass=null,this.matrix=new JJ,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new t9,this._frameExtents=new Y0(1,1),this._viewportCount=1,this._viewports=[new DJ(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(J){let Q=this.camera;xZ.setFromMatrixPosition(J.matrixWorld),Q.position.copy(xZ),gZ.setFromMatrixPosition(J.target.matrixWorld),Q.lookAt(gZ),Q.updateMatrixWorld(),this._updateMatrix(Q,this.matrix,this._frustum)}_updateMatrix(J,Q,$,Z){JQ.multiplyMatrices(J.projectionMatrix,J.matrixWorldInverse),$.setFromProjectionMatrix(JQ,J.coordinateSystem,J.reversedDepth);let K=this._frameExtents,W=Z?Z.z/K.x:1,H=Z?Z.w/K.y:1,Y=Z?Z.x/K.x:0,X=Z?Z.y/K.y:0;if(J.coordinateSystem===2001||J.reversedDepth)Q.set(0.5*W,0,0,0.5*W+Y,0,0.5*H,0,0.5*H+X,0,0,1,0,0,0,0,1);else Q.set(0.5*W,0,0,0.5*W+Y,0,0.5*H,0,0.5*H+X,0,0,0.5,0.5,0,0,0,1);Q.multiply(JQ)}getViewport(J){return this._viewports[J]}getFrameExtents(){return this._frameExtents}dispose(){if(this.map)this.map.dispose();if(this.mapPass)this.mapPass.dispose()}copy(J){return this.camera=J.camera.clone(),this.intensity=J.intensity,this.bias=J.bias,this.radius=J.radius,this.autoUpdate=J.autoUpdate,this.needsUpdate=J.needsUpdate,this.normalBias=J.normalBias,this.blurSamples=J.blurSamples,this.mapSize.copy(J.mapSize),this.mapType=J.mapType,this.biasNode=J.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let J={};return J.intensity=this.intensity,J.bias=this.bias,J.normalBias=this.normalBias,J.radius=this.radius,J.blurSamples=this.blurSamples,J.mapSize=this.mapSize.toArray(),J.mapType=this.mapType,J.camera=this.camera.toJSON(!1).object,delete J.camera.matrix,J}}var x7=new j,g7=new yJ,W9=new j;class L6 extends RJ{constructor(){super();this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new JJ,this.projectionMatrix=new JJ,this.projectionMatrixInverse=new JJ,this.coordinateSystem=2000,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(J,Q){return super.copy(J,Q),this.matrixWorldInverse.copy(J.matrixWorldInverse),this.projectionMatrix.copy(J.projectionMatrix),this.projectionMatrixInverse.copy(J.projectionMatrixInverse),this.coordinateSystem=J.coordinateSystem,this}getWorldDirection(J){return super.getWorldDirection(J).negate()}updateMatrixWorld(J){if(super.updateMatrixWorld(J),this.matrixWorld.decompose(x7,g7,W9),W9.x===1&&W9.y===1&&W9.z===1)this.matrixWorldInverse.copy(this.matrixWorld).invert();else this.matrixWorldInverse.compose(x7,g7,W9.set(1,1,1)).invert()}updateWorldMatrix(J,Q,$=!1){if(super.updateWorldMatrix(J,Q,$),this.matrixWorld.decompose(x7,g7,W9),W9.x===1&&W9.y===1&&W9.z===1)this.matrixWorldInverse.copy(this.matrixWorld).invert();else this.matrixWorldInverse.compose(x7,g7,W9.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}}var S9=new j,pZ=new Y0,mZ=new Y0;class nJ extends L6{constructor(J=50,Q=1,$=0.1,Z=2000){super();this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=J,this.zoom=1,this.near=$,this.far=Z,this.focus=10,this.aspect=Q,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(J,Q){return super.copy(J,Q),this.fov=J.fov,this.zoom=J.zoom,this.near=J.near,this.far=J.far,this.focus=J.focus,this.aspect=J.aspect,this.view=J.view===null?null:Object.assign({},J.view),this.filmGauge=J.filmGauge,this.filmOffset=J.filmOffset,this}setFocalLength(J){let Q=0.5*this.getFilmHeight()/J;this.fov=m7*2*Math.atan(Q),this.updateProjectionMatrix()}getFocalLength(){let J=Math.tan(T6*0.5*this.fov);return 0.5*this.getFilmHeight()/J}getEffectiveFOV(){return m7*2*Math.atan(Math.tan(T6*0.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(J,Q,$){S9.set(-1,-1,0.5).applyMatrix4(this.projectionMatrixInverse),Q.set(S9.x,S9.y).multiplyScalar(-J/S9.z),S9.set(1,1,0.5).applyMatrix4(this.projectionMatrixInverse),$.set(S9.x,S9.y).multiplyScalar(-J/S9.z)}getViewSize(J,Q){return this.getViewBounds(J,pZ,mZ),Q.subVectors(mZ,pZ)}setViewOffset(J,Q,$,Z,K,W){if(this.aspect=J/Q,this.view===null)this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1};this.view.enabled=!0,this.view.fullWidth=J,this.view.fullHeight=Q,this.view.offsetX=$,this.view.offsetY=Z,this.view.width=K,this.view.height=W,this.updateProjectionMatrix()}clearViewOffset(){if(this.view!==null)this.view.enabled=!1;this.updateProjectionMatrix()}updateProjectionMatrix(){let J=this.near,Q=J*Math.tan(T6*0.5*this.fov)/this.zoom,$=2*Q,Z=this.aspect*$,K=-0.5*Z,W=this.view;if(this.view!==null&&this.view.enabled){let{fullWidth:Y,fullHeight:X}=W;K+=W.offsetX*Z/Y,Q-=W.offsetY*$/X,Z*=W.width/Y,$*=W.height/X}let H=this.filmOffset;if(H!==0)K+=J*H/this.getFilmWidth();this.projectionMatrix.makePerspective(K,K+Z,Q,Q-$,J,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(J){let Q=super.toJSON(J);if(Q.object.fov=this.fov,Q.object.zoom=this.zoom,Q.object.near=this.near,Q.object.far=this.far,Q.object.focus=this.focus,Q.object.aspect=this.aspect,this.view!==null)Q.object.view=Object.assign({},this.view);return Q.object.filmGauge=this.filmGauge,Q.object.filmOffset=this.filmOffset,Q}}class V6 extends L6{constructor(J=-1,Q=1,$=1,Z=-1,K=0.1,W=2000){super();this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=J,this.right=Q,this.top=$,this.bottom=Z,this.near=K,this.far=W,this.updateProjectionMatrix()}copy(J,Q){return super.copy(J,Q),this.left=J.left,this.right=J.right,this.top=J.top,this.bottom=J.bottom,this.near=J.near,this.far=J.far,this.zoom=J.zoom,this.view=J.view===null?null:Object.assign({},J.view),this}setViewOffset(J,Q,$,Z,K,W){if(this.view===null)this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1};this.view.enabled=!0,this.view.fullWidth=J,this.view.fullHeight=Q,this.view.offsetX=$,this.view.offsetY=Z,this.view.width=K,this.view.height=W,this.updateProjectionMatrix()}clearViewOffset(){if(this.view!==null)this.view.enabled=!1;this.updateProjectionMatrix()}updateProjectionMatrix(){let J=(this.right-this.left)/(2*this.zoom),Q=(this.top-this.bottom)/(2*this.zoom),$=(this.right+this.left)/2,Z=(this.top+this.bottom)/2,K=$-J,W=$+J,H=Z+Q,Y=Z-Q;if(this.view!==null&&this.view.enabled){let X=(this.right-this.left)/this.view.fullWidth/this.zoom,U=(this.top-this.bottom)/this.view.fullHeight/this.zoom;K+=X*this.view.offsetX,W=K+X*this.view.width,H-=U*this.view.offsetY,Y=H-U*this.view.height}this.projectionMatrix.makeOrthographic(K,W,H,Y,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(J){let Q=super.toJSON(J);if(Q.object.zoom=this.zoom,Q.object.left=this.left,Q.object.right=this.right,Q.object.top=this.top,Q.object.bottom=this.bottom,Q.object.near=this.near,Q.object.far=this.far,this.view!==null)Q.object.view=Object.assign({},this.view);return Q}}class QW extends p${constructor(){super(new V6(-5,5,5,-5,0.5,500));this.isDirectionalLightShadow=!0}}class $W extends k6{constructor(J,Q){super(J,Q);this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(RJ.DEFAULT_UP),this.updateMatrix(),this.target=new RJ,this.shadow=new QW}dispose(){super.dispose(),this.shadow.dispose()}copy(J){return super.copy(J),this.target=J.target.clone(),this.shadow=J.shadow.clone(),this}toJSON(J){let Q=super.toJSON(J);return Q.object.shadow=this.shadow.toJSON(),Q.object.target=this.target.uuid,Q}}var p7;class m${static getContext(){if(p7===void 0)p7=new(window.AudioContext||window.webkitAudioContext);return p7}static setContext(J){p7=J}}var B8=-90,z8=1;class X7 extends RJ{constructor(J,Q,$){super();this.type="CubeCamera",this.renderTarget=$,this.coordinateSystem=null,this.activeMipmapLevel=0;let Z=new nJ(B8,z8,J,Q);Z.layers=this.layers,this.add(Z);let K=new nJ(B8,z8,J,Q);K.layers=this.layers,this.add(K);let W=new nJ(B8,z8,J,Q);W.layers=this.layers,this.add(W);let H=new nJ(B8,z8,J,Q);H.layers=this.layers,this.add(H);let Y=new nJ(B8,z8,J,Q);Y.layers=this.layers,this.add(Y);let X=new nJ(B8,z8,J,Q);X.layers=this.layers,this.add(X)}updateCoordinateSystem(){let J=this.coordinateSystem,Q=this.children.concat(),[$,Z,K,W,H,Y]=Q;for(let X of Q)this.remove(X);if(J===2000)$.up.set(0,1,0),$.lookAt(1,0,0),Z.up.set(0,1,0),Z.lookAt(-1,0,0),K.up.set(0,0,-1),K.lookAt(0,1,0),W.up.set(0,0,1),W.lookAt(0,-1,0),H.up.set(0,1,0),H.lookAt(0,0,1),Y.up.set(0,1,0),Y.lookAt(0,0,-1);else if(J===2001)$.up.set(0,-1,0),$.lookAt(-1,0,0),Z.up.set(0,-1,0),Z.lookAt(1,0,0),K.up.set(0,0,1),K.lookAt(0,1,0),W.up.set(0,0,-1),W.lookAt(0,-1,0),H.up.set(0,-1,0),H.lookAt(0,0,1),Y.up.set(0,-1,0),Y.lookAt(0,0,-1);else throw Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+J);for(let X of Q)this.add(X),X.updateMatrixWorld()}update(J,Q){if(this.parent===null)this.updateMatrixWorld();let{renderTarget:$,activeMipmapLevel:Z}=this;if(this.coordinateSystem!==J.coordinateSystem)this.coordinateSystem=J.coordinateSystem,this.updateCoordinateSystem();let[K,W,H,Y,X,U]=this.children,N=J.getRenderTarget(),E=J.getActiveCubeFace(),G=J.getActiveMipmapLevel(),D=J.xr.enabled;J.xr.enabled=!1;let R=$.texture.mipmapsAutoUpdate;$.texture.mipmapsAutoUpdate=!1;let k=!1;if(J.isWebGLRenderer===!0)k=J.state.buffers.depth.getReversed();else k=J.reversedDepthBuffer;if(J.setRenderTarget($,0,Z),k&&J.autoClear===!1)J.clearDepth();if(J.render(Q,K),J.setRenderTarget($,1,Z),k&&J.autoClear===!1)J.clearDepth();if(J.render(Q,W),J.setRenderTarget($,2,Z),k&&J.autoClear===!1)J.clearDepth();if(J.render(Q,H),J.setRenderTarget($,3,Z),k&&J.autoClear===!1)J.clearDepth();if(J.render(Q,Y),J.setRenderTarget($,4,Z),k&&J.autoClear===!1)J.clearDepth();if(J.render(Q,X),$.texture.mipmapsAutoUpdate=R,J.setRenderTarget($,5,Z),k&&J.autoClear===!1)J.clearDepth();J.render(Q,U),J.setRenderTarget(N,E,G),J.xr.enabled=D,$.texture.needsPMREMUpdate=!0}}class l$ extends nJ{constructor(J=[]){super();this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=J,this.perCameraFrustumCulled=!1}}class d${constructor(){this._previousTime=0,this._currentTime=0,this._startTime=performance.now(),this._delta=0,this._elapsed=0,this._timescale=1,this._document=null,this._pageVisibilityHandler=null}connect(J){if(this._document=J,J.hidden!==void 0)this._pageVisibilityHandler=KY.bind(this),J.addEventListener("visibilitychange",this._pageVisibilityHandler,!1)}disconnect(){if(this._pageVisibilityHandler!==null)this._document.removeEventListener("visibilitychange",this._pageVisibilityHandler),this._pageVisibilityHandler=null;this._document=null}getDelta(){return this._delta/1000}getElapsed(){return this._elapsed/1000}getTimescale(){return this._timescale}setTimescale(J){return this._timescale=J,this}reset(){return this._currentTime=performance.now()-this._startTime,this}dispose(){this.disconnect()}update(J){if(this._pageVisibilityHandler!==null&&this._document.hidden===!0)this._delta=0;else this._previousTime=this._currentTime,this._currentTime=(J!==void 0?J:performance.now())-this._startTime,this._delta=(this._currentTime-this._previousTime)*this._timescale,this._elapsed+=this._delta;return this}}function KY(){if(this._document.hidden===!1)this.reset()}var n9=new j,QQ=new yJ,WY=new j,s9=new j,i9=new j;class ZW extends RJ{constructor(){super();this.type="AudioListener",this.context=m$.getContext(),this.gain=this.context.createGain(),this.gain.connect(this.context.destination),this.filter=null,this.timeDelta=0,this._timer=new d$}getInput(){return this.gain}removeFilter(){if(this.filter!==null)this.gain.disconnect(this.filter),this.filter.disconnect(this.context.destination),this.gain.connect(this.context.destination),this.filter=null;return this}getFilter(){return this.filter}setFilter(J){if(this.filter!==null)this.gain.disconnect(this.filter),this.filter.disconnect(this.context.destination);else this.gain.disconnect(this.context.destination);return this.filter=J,this.gain.connect(this.filter),this.filter.connect(this.context.destination),this}getMasterVolume(){return this.gain.gain.value}setMasterVolume(J){return this.gain.gain.setTargetAtTime(J,this.context.currentTime,0.01),this}updateMatrixWorld(J){super.updateMatrixWorld(J),this._timer.update();let Q=this.context.listener;if(this.timeDelta=this._timer.getDelta(),this.matrixWorld.decompose(n9,QQ,WY),s9.set(0,0,-1).applyQuaternion(QQ),i9.set(0,1,0).applyQuaternion(QQ),Q.positionX){let $=this.context.currentTime+this.timeDelta;Q.positionX.linearRampToValueAtTime(n9.x,$),Q.positionY.linearRampToValueAtTime(n9.y,$),Q.positionZ.linearRampToValueAtTime(n9.z,$),Q.forwardX.linearRampToValueAtTime(s9.x,$),Q.forwardY.linearRampToValueAtTime(s9.y,$),Q.forwardZ.linearRampToValueAtTime(s9.z,$),Q.upX.linearRampToValueAtTime(i9.x,$),Q.upY.linearRampToValueAtTime(i9.y,$),Q.upZ.linearRampToValueAtTime(i9.z,$)}else Q.setPosition(n9.x,n9.y,n9.z),Q.setOrientation(s9.x,s9.y,s9.z,i9.x,i9.y,i9.z)}}class u$ extends RJ{constructor(J){super();this.type="Audio",this.listener=J,this.context=J.context,this.gain=this.context.createGain(),this.gain.connect(J.getInput()),this.autoplay=!1,this.buffer=null,this.detune=0,this.loop=!1,this.loopStart=0,this.loopEnd=0,this.offset=0,this.duration=void 0,this.playbackRate=1,this.isPlaying=!1,this.hasPlaybackControl=!0,this.source=null,this.sourceType="empty",this._startedAt=0,this._progress=0,this._connected=!1,this.filters=[]}getOutput(){return this.gain}setNodeSource(J){return this.hasPlaybackControl=!1,this.sourceType="audioNode",this.source=J,this.connect(),this}setMediaElementSource(J){return this.hasPlaybackControl=!1,this.sourceType="mediaNode",this.source=this.context.createMediaElementSource(J),this.connect(),this}setMediaStreamSource(J){return this.hasPlaybackControl=!1,this.sourceType="mediaStreamNode",this.source=this.context.createMediaStreamSource(J),this.connect(),this}setBuffer(J){if(this.buffer=J,this.sourceType="buffer",this.autoplay)this.play();return this}play(J=0){if(this.isPlaying===!0){T0("Audio: Audio is already playing.");return}if(this.hasPlaybackControl===!1){T0("Audio: this Audio has no playback control.");return}this._startedAt=this.context.currentTime+J;let Q=this.context.createBufferSource();return Q.buffer=this.buffer,Q.loop=this.loop,Q.loopStart=this.loopStart,Q.loopEnd=this.loopEnd,Q.onended=this.onEnded.bind(this),Q.start(this._startedAt,this._progress+this.offset,this.duration),this.isPlaying=!0,this.source=Q,this.setDetune(this.detune),this.setPlaybackRate(this.playbackRate),this.connect()}pause(){if(this.hasPlaybackControl===!1){T0("Audio: this Audio has no playback control.");return}if(this.isPlaying===!0){if(this._progress+=Math.max(this.context.currentTime-this._startedAt,0)*this.playbackRate,this.loop===!0)this._progress=this._progress%(this.duration||this.buffer.duration);this.source.stop(),this.source.onended=null,this.isPlaying=!1}return this}stop(J=0){if(this.hasPlaybackControl===!1){T0("Audio: this Audio has no playback control.");return}if(this._progress=0,this.source!==null)this.source.stop(this.context.currentTime+J),this.source.onended=null;return this.isPlaying=!1,this}connect(){if(this.filters.length>0){this.source.connect(this.filters[0]);for(let J=1,Q=this.filters.length;J<Q;J++)this.filters[J-1].connect(this.filters[J]);this.filters[this.filters.length-1].connect(this.getOutput())}else this.source.connect(this.getOutput());return this._connected=!0,this}disconnect(){if(this._connected===!1)return;if(this.filters.length>0){this.source.disconnect(this.filters[0]);for(let J=1,Q=this.filters.length;J<Q;J++)this.filters[J-1].disconnect(this.filters[J]);this.filters[this.filters.length-1].disconnect(this.getOutput())}else this.source.disconnect(this.getOutput());return this._connected=!1,this}getFilters(){return this.filters}setFilters(J){if(!J)J=[];if(this._connected===!0)this.disconnect(),this.filters=J.slice(),this.connect();else this.filters=J.slice();return this}setDetune(J){if(this.detune=J,this.isPlaying===!0&&this.source.detune!==void 0)this.source.detune.setTargetAtTime(this.detune,this.context.currentTime,0.01);return this}getDetune(){return this.detune}getFilter(){return this.getFilters()[0]}setFilter(J){return this.setFilters(J?[J]:[])}setPlaybackRate(J){if(this.hasPlaybackControl===!1){T0("Audio: this Audio has no playback control.");return}if(this.playbackRate=J,this.isPlaying===!0)this.source.playbackRate.setTargetAtTime(this.playbackRate,this.context.currentTime,0.01);return this}getPlaybackRate(){return this.playbackRate}onEnded(){this.isPlaying=!1,this._progress=0}getLoop(){if(this.hasPlaybackControl===!1)return T0("Audio: this Audio has no playback control."),!1;return this.loop}setLoop(J){if(this.hasPlaybackControl===!1){T0("Audio: this Audio has no playback control.");return}if(this.loop=J,this.isPlaying===!0)this.source.loop=this.loop;return this}setLoopStart(J){return this.loopStart=J,this}setLoopEnd(J){return this.loopEnd=J,this}getVolume(){return this.gain.gain.value}setVolume(J){return this.gain.gain.setTargetAtTime(J,this.context.currentTime,0.01),this}copy(J,Q){if(super.copy(J,Q),J.sourceType!=="buffer")return T0("Audio: Audio source type cannot be copied."),this;return this.autoplay=J.autoplay,this.buffer=J.buffer,this.detune=J.detune,this.loop=J.loop,this.loopStart=J.loopStart,this.loopEnd=J.loopEnd,this.offset=J.offset,this.duration=J.duration,this.playbackRate=J.playbackRate,this.hasPlaybackControl=J.hasPlaybackControl,this.sourceType=J.sourceType,this.filters=J.filters.slice(),this}clone(J){return new this.constructor(this.listener).copy(this,J)}}var o9=new j,lZ=new yJ,HY=new j,a9=new j;class KW extends u${constructor(J){super(J);this.panner=this.context.createPanner(),this.panner.panningModel="HRTF",this.panner.connect(this.gain)}connect(){return super.connect(),this.panner.connect(this.gain),this}disconnect(){return super.disconnect(),this.panner.disconnect(this.gain),this}getOutput(){return this.panner}getRefDistance(){return this.panner.refDistance}setRefDistance(J){return this.panner.refDistance=J,this}getRolloffFactor(){return this.panner.rolloffFactor}setRolloffFactor(J){return this.panner.rolloffFactor=J,this}getDistanceModel(){return this.panner.distanceModel}setDistanceModel(J){return this.panner.distanceModel=J,this}getMaxDistance(){return this.panner.maxDistance}setMaxDistance(J){return this.panner.maxDistance=J,this}setDirectionalCone(J,Q,$){return this.panner.coneInnerAngle=J,this.panner.coneOuterAngle=Q,this.panner.coneOuterGain=$,this}updateMatrixWorld(J){if(super.updateMatrixWorld(J),this.hasPlaybackControl===!0&&this.isPlaying===!1)return;this.matrixWorld.decompose(o9,lZ,HY),a9.set(0,0,1).applyQuaternion(lZ);let Q=this.panner;if(Q.positionX){let $=this.context.currentTime+this.listener.timeDelta;Q.positionX.linearRampToValueAtTime(o9.x,$),Q.positionY.linearRampToValueAtTime(o9.y,$),Q.positionZ.linearRampToValueAtTime(o9.z,$),Q.orientationX.linearRampToValueAtTime(a9.x,$),Q.orientationY.linearRampToValueAtTime(a9.y,$),Q.orientationZ.linearRampToValueAtTime(a9.z,$)}else Q.setPosition(o9.x,o9.y,o9.z),Q.setOrientation(a9.x,a9.y,a9.z)}}var c$="\\[\\]\\.:\\/",YY=new RegExp("["+c$+"]","g"),n$="[^"+c$+"]",XY="[^"+c$.replace("\\.","")+"]",UY=/((?:WC+[\/:])*)/.source.replace("WC",n$),GY=/(WCOD+)?/.source.replace("WCOD",XY),NY=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",n$),EY=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",n$),qY=new RegExp("^"+UY+GY+NY+EY+"$"),FY=["material","materials","bones","map"];class WW{constructor(J,Q,$){let Z=$||XJ.parseTrackName(Q);this._targetGroup=J,this._bindings=J.subscribe_(Q,Z)}getValue(J,Q){this.bind();let $=this._targetGroup.nCachedObjects_,Z=this._bindings[$];if(Z!==void 0)Z.getValue(J,Q)}setValue(J,Q){let $=this._bindings;for(let Z=this._targetGroup.nCachedObjects_,K=$.length;Z!==K;++Z)$[Z].setValue(J,Q)}bind(){let J=this._bindings;for(let Q=this._targetGroup.nCachedObjects_,$=J.length;Q!==$;++Q)J[Q].bind()}unbind(){let J=this._bindings;for(let Q=this._targetGroup.nCachedObjects_,$=J.length;Q!==$;++Q)J[Q].unbind()}}class XJ{constructor(J,Q,$){this.path=Q,this.parsedPath=$||XJ.parseTrackName(Q),this.node=XJ.findNode(J,this.parsedPath.nodeName),this.rootNode=J,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(J,Q,$){if(!(J&&J.isAnimationObjectGroup))return new XJ(J,Q,$);else return new XJ.Composite(J,Q,$)}static sanitizeNodeName(J){return J.replace(/\s/g,"_").replace(YY,"")}static parseTrackName(J){let Q=qY.exec(J);if(Q===null)throw Error("THREE.PropertyBinding: Cannot parse trackName: "+J);let $={nodeName:Q[2],objectName:Q[3],objectIndex:Q[4],propertyName:Q[5],propertyIndex:Q[6]},Z=$.nodeName&&$.nodeName.lastIndexOf(".");if(Z!==void 0&&Z!==-1){let K=$.nodeName.substring(Z+1);if(FY.indexOf(K)!==-1)$.nodeName=$.nodeName.substring(0,Z),$.objectName=K}if($.propertyName===null||$.propertyName.length===0)throw Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+J);return $}static findNode(J,Q){if(Q===void 0||Q===""||Q==="."||Q===-1||Q===J.name||Q===J.uuid)return J;if(J.skeleton){let $=J.skeleton.getBoneByName(Q);if($!==void 0)return $}if(J.children){let $=function(K){for(let W=0;W<K.length;W++){let H=K[W];if(H.name===Q||H.uuid===Q)return H;let Y=$(H.children);if(Y)return Y}return null},Z=$(J.children);if(Z)return Z}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(J,Q){J[Q]=this.targetObject[this.propertyName]}_getValue_array(J,Q){let $=this.resolvedProperty;for(let Z=0,K=$.length;Z!==K;++Z)J[Q++]=$[Z]}_getValue_arrayElement(J,Q){J[Q]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(J,Q){this.resolvedProperty.toArray(J,Q)}_setValue_direct(J,Q){this.targetObject[this.propertyName]=J[Q]}_setValue_direct_setNeedsUpdate(J,Q){this.targetObject[this.propertyName]=J[Q],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(J,Q){this.targetObject[this.propertyName]=J[Q],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(J,Q){let $=this.resolvedProperty;for(let Z=0,K=$.length;Z!==K;++Z)$[Z]=J[Q++]}_setValue_array_setNeedsUpdate(J,Q){let $=this.resolvedProperty;for(let Z=0,K=$.length;Z!==K;++Z)$[Z]=J[Q++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(J,Q){let $=this.resolvedProperty;for(let Z=0,K=$.length;Z!==K;++Z)$[Z]=J[Q++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(J,Q){this.resolvedProperty[this.propertyIndex]=J[Q]}_setValue_arrayElement_setNeedsUpdate(J,Q){this.resolvedProperty[this.propertyIndex]=J[Q],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(J,Q){this.resolvedProperty[this.propertyIndex]=J[Q],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(J,Q){this.resolvedProperty.fromArray(J,Q)}_setValue_fromArray_setNeedsUpdate(J,Q){this.resolvedProperty.fromArray(J,Q),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(J,Q){this.resolvedProperty.fromArray(J,Q),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(J,Q){this.bind(),this.getValue(J,Q)}_setValue_unbound(J,Q){this.bind(),this.setValue(J,Q)}bind(){let J=this.node,Q=this.parsedPath,$=Q.objectName,Z=Q.propertyName,K=Q.propertyIndex;if(!J)J=XJ.findNode(this.rootNode,Q.nodeName),this.node=J;if(this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!J){T0("PropertyBinding: No target node found for track: "+this.path+".");return}if($){let X=Q.objectIndex;switch($){case"materials":if(!J.material){g0("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!J.material.materials){g0("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}J=J.material.materials;break;case"bones":if(!J.skeleton){g0("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}J=J.skeleton.bones;for(let U=0;U<J.length;U++)if(J[U].name===X){X=U;break}break;case"map":if("map"in J){J=J.map;break}if(!J.material){g0("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!J.material.map){g0("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}J=J.material.map;break;default:if(J[$]===void 0){g0("PropertyBinding: Can not bind to objectName of node undefined.",this);return}J=J[$]}if(X!==void 0){if(J[X]===void 0){g0("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,J);return}J=J[X]}}let W=J[Z];if(W===void 0){let X=Q.nodeName;g0("PropertyBinding: Trying to update property for track: "+X+"."+Z+" but it wasn't found.",J);return}let H=this.Versioning.None;if(this.targetObject=J,J.isMaterial===!0)H=this.Versioning.NeedsUpdate;else if(J.isObject3D===!0)H=this.Versioning.MatrixWorldNeedsUpdate;let Y=this.BindingType.Direct;if(K!==void 0){if(Z==="morphTargetInfluences"){if(!J.geometry){g0("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!J.geometry.morphAttributes){g0("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}if(J.morphTargetDictionary[K]!==void 0)K=J.morphTargetDictionary[K]}Y=this.BindingType.ArrayElement,this.resolvedProperty=W,this.propertyIndex=K}else if(W.fromArray!==void 0&&W.toArray!==void 0)Y=this.BindingType.HasFromToArray,this.resolvedProperty=W;else if(Array.isArray(W))Y=this.BindingType.EntireArray,this.resolvedProperty=W;else this.propertyName=Z;this.getValue=this.GetterByBindingType[Y],this.setValue=this.SetterByBindingTypeAndVersioning[Y][H]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}}XJ.Composite=WW;XJ.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};XJ.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};XJ.prototype.GetterByBindingType=[XJ.prototype._getValue_direct,XJ.prototype._getValue_array,XJ.prototype._getValue_arrayElement,XJ.prototype._getValue_toArray];XJ.prototype.SetterByBindingTypeAndVersioning=[[XJ.prototype._setValue_direct,XJ.prototype._setValue_direct_setNeedsUpdate,XJ.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[XJ.prototype._setValue_array,XJ.prototype._setValue_array_setNeedsUpdate,XJ.prototype._setValue_array_setMatrixWorldNeedsUpdate],[XJ.prototype._setValue_arrayElement,XJ.prototype._setValue_arrayElement_setNeedsUpdate,XJ.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[XJ.prototype._setValue_fromArray,XJ.prototype._setValue_fromArray_setNeedsUpdate,XJ.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var E5=new Float32Array(1);class HW{constructor(J=1,Q=0,$=0){this.radius=J,this.phi=Q,this.theta=$}set(J,Q,$){return this.radius=J,this.phi=Q,this.theta=$,this}copy(J){return this.radius=J.radius,this.phi=J.phi,this.theta=J.theta,this}makeSafe(){return this.phi=n0(this.phi,0.000001,Math.PI-0.000001),this}setFromVector3(J){return this.setFromCartesianCoords(J.x,J.y,J.z)}setFromCartesianCoords(J,Q,$){if(this.radius=Math.sqrt(J*J+Q*Q+$*$),this.radius===0)this.theta=0,this.phi=0;else this.theta=Math.atan2(J,$),this.phi=Math.acos(n0(Q/this.radius,-1,1));return this}clone(){return new this.constructor().copy(this)}}class YW{static{this.prototype.isMatrix2=!0}constructor(J,Q,$,Z){if(this.elements=[1,0,0,1],J!==void 0)this.set(J,Q,$,Z)}identity(){return this.set(1,0,0,1),this}fromArray(J,Q=0){for(let $=0;$<4;$++)this.elements[$]=J[$+Q];return this}set(J,Q,$,Z){let K=this.elements;return K[0]=J,K[2]=Q,K[1]=$,K[3]=Z,this}}function s$(J,Q,$,Z){let K=DY(Z);switch($){case 1021:return J*Q;case 1028:return J*Q/K.components*K.byteLength;case 1029:return J*Q/K.components*K.byteLength;case 1030:return J*Q*2/K.components*K.byteLength;case 1031:return J*Q*2/K.components*K.byteLength;case 1022:return J*Q*3/K.components*K.byteLength;case 1023:return J*Q*4/K.components*K.byteLength;case 1033:return J*Q*4/K.components*K.byteLength;case 33776:case 33777:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*8;case 33778:case 33779:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*16;case 35841:case 35843:return Math.max(J,16)*Math.max(Q,8)/4;case 35840:case 35842:return Math.max(J,8)*Math.max(Q,8)/2;case 36196:case 37492:case 37488:case 37489:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*8;case 37496:case 37490:case 37491:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*16;case 37808:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*16;case 37809:return Math.floor((J+4)/5)*Math.floor((Q+3)/4)*16;case 37810:return Math.floor((J+4)/5)*Math.floor((Q+4)/5)*16;case 37811:return Math.floor((J+5)/6)*Math.floor((Q+4)/5)*16;case 37812:return Math.floor((J+5)/6)*Math.floor((Q+5)/6)*16;case 37813:return Math.floor((J+7)/8)*Math.floor((Q+4)/5)*16;case 37814:return Math.floor((J+7)/8)*Math.floor((Q+5)/6)*16;case 37815:return Math.floor((J+7)/8)*Math.floor((Q+7)/8)*16;case 37816:return Math.floor((J+9)/10)*Math.floor((Q+4)/5)*16;case 37817:return Math.floor((J+9)/10)*Math.floor((Q+5)/6)*16;case 37818:return Math.floor((J+9)/10)*Math.floor((Q+7)/8)*16;case 37819:return Math.floor((J+9)/10)*Math.floor((Q+9)/10)*16;case 37820:return Math.floor((J+11)/12)*Math.floor((Q+9)/10)*16;case 37821:return Math.floor((J+11)/12)*Math.floor((Q+11)/12)*16;case 36492:case 36494:case 36495:return Math.ceil(J/4)*Math.ceil(Q/4)*16;case 36283:case 36284:return Math.ceil(J/4)*Math.ceil(Q/4)*8;case 36285:case 36286:return Math.ceil(J/4)*Math.ceil(Q/4)*16}throw Error(`Unable to determine texture byte length for ${$} format.`)}function DY(J){switch(J){case 1009:case 1010:return{byteLength:1,components:1};case 1012:case 1011:case 1016:return{byteLength:2,components:1};case 1017:case 1018:return{byteLength:2,components:4};case 1014:case 1013:case 1015:return{byteLength:4,components:1};case 35902:case 35899:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${J}.`)}if(typeof __THREE_DEVTOOLS__<"u")__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));if(typeof window<"u")if(window.__THREE__)T0("WARNING: Multiple instances of Three.js being imported.");else window.__THREE__="187";function wW(){let J=null,Q=!1,$=null,Z=null;function K(W,H){Z=J.requestAnimationFrame(K),$(W,H)}return{start:function(){if(Q===!0)return;if($===null)return;if(J===null)return;Z=J.requestAnimationFrame(K),Q=!0},stop:function(){if(J!==null)J.cancelAnimationFrame(Z);Q=!1},setAnimationLoop:function(W){$=W},setContext:function(W){J=W}}}function OY(J){let Q=new WeakMap;function $(Y,X){let{array:U,usage:N}=Y,E=U.byteLength,G=J.createBuffer();J.bindBuffer(X,G),J.bufferData(X,U,N),Y.onUploadCallback();let D;if(U instanceof Float32Array)D=J.FLOAT;else if(typeof Float16Array<"u"&&U instanceof Float16Array)D=J.HALF_FLOAT;else if(U instanceof Uint16Array)if(Y.isFloat16BufferAttribute)D=J.HALF_FLOAT;else D=J.UNSIGNED_SHORT;else if(U instanceof Int16Array)D=J.SHORT;else if(U instanceof Uint32Array)D=J.UNSIGNED_INT;else if(U instanceof Int32Array)D=J.INT;else if(U instanceof Int8Array)D=J.BYTE;else if(U instanceof Uint8Array)D=J.UNSIGNED_BYTE;else if(U instanceof Uint8ClampedArray)D=J.UNSIGNED_BYTE;else throw Error("THREE.WebGLAttributes: Unsupported buffer data format: "+U);return{buffer:G,type:D,bytesPerElement:U.BYTES_PER_ELEMENT,version:Y.version,size:E}}function Z(Y,X,U){let{array:N,updateRanges:E}=X;if(J.bindBuffer(U,Y),E.length===0)J.bufferSubData(U,0,N);else{E.sort((D,R)=>D.start-R.start);let G=0;for(let D=1;D<E.length;D++){let R=E[G],k=E[D];if(k.start<=R.start+R.count+1)R.count=Math.max(R.count,k.start+k.count-R.start);else++G,E[G]=k}E.length=G+1;for(let D=0,R=E.length;D<R;D++){let k=E[D];J.bufferSubData(U,k.start*N.BYTES_PER_ELEMENT,N,k.start,k.count)}X.clearUpdateRanges()}X.onUploadCallback()}function K(Y){if(Y.isInterleavedBufferAttribute)Y=Y.data;return Q.get(Y)}function W(Y){if(Y.isInterleavedBufferAttribute)Y=Y.data;let X=Q.get(Y);if(X)J.deleteBuffer(X.buffer),Q.delete(Y)}function H(Y,X){if(Y.isInterleavedBufferAttribute)Y=Y.data;if(Y.isGLBufferAttribute){let N=Q.get(Y);if(!N||N.version<Y.version)Q.set(Y,{buffer:Y.buffer,type:Y.type,bytesPerElement:Y.elementSize,version:Y.version});return}let U=Q.get(Y);if(U===void 0)Q.set(Y,$(Y,X));else if(U.version<Y.version){if(U.size!==Y.array.byteLength)throw Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");Z(U.buffer,Y,X),U.version=Y.version}}return{get:K,remove:W,update:H}}var RY=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,MY=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,kY=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,LY=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,VY=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,BY=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,zY=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,IY=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,AY=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,_Y=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,CY=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,PY=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,wY=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,TY=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,SY=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,jY=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,yY=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,vY=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,fY=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,hY=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,bY=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,xY=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,gY=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,pY=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,mY=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,lY=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,dY=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,uY=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,cY=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,nY="gl_FragColor = linearToOutputTexel( gl_FragColor );",sY=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,iY=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,oY=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,aY=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,rY=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,tY=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,eY=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,JX=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,QX=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,$X=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,ZX=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,KX=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,WX=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,HX=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,YX=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,XX=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,UX=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,GX=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,NX=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,EX=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,qX=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,FX=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,DX=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,OX=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,RX=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,MX=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,kX=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,LX=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,VX=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,BX=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,zX=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,IX=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,AX=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,_X=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,CX=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,PX=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,wX=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,TX=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,SX=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,jX=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,yX=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,vX=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,fX=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,hX=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,bX=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,xX=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,gX=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,pX=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,mX=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,lX=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,dX=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,uX=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,cX=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,nX=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,sX=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,iX=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,oX=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,aX=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,rX=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,tX=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,eX=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,JU=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,QU=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,$U=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,ZU=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,KU=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,WU=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,HU=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,YU=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,XU=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,UU=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,GU=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,NU=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,EU=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,qU=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,FU=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,DU=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,OU=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,RU=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,MU=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,kU=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,LU=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,VU=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,BU=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,zU=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,IU=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,AU=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,_U=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,CU=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,PU=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,wU=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,TU=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,SU=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,jU=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,yU=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,vU=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,fU=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,hU=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,bU=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,xU=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,gU=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,pU=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,mU=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,lU=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,dU=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,uU=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,cU=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,nU=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,sU=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,iU=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,oU=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,s0={alphahash_fragment:RY,alphahash_pars_fragment:MY,alphamap_fragment:kY,alphamap_pars_fragment:LY,alphatest_fragment:VY,alphatest_pars_fragment:BY,aomap_fragment:zY,aomap_pars_fragment:IY,batching_pars_vertex:AY,batching_vertex:_Y,begin_vertex:CY,beginnormal_vertex:PY,bsdfs:wY,iridescence_fragment:TY,bumpmap_pars_fragment:SY,clipping_planes_fragment:jY,clipping_planes_pars_fragment:yY,clipping_planes_pars_vertex:vY,clipping_planes_vertex:fY,color_fragment:hY,color_pars_fragment:bY,color_pars_vertex:xY,color_vertex:gY,common:pY,defaultnormal_vertex:mY,displacementmap_pars_vertex:lY,displacementmap_vertex:dY,emissivemap_fragment:uY,emissivemap_pars_fragment:cY,colorspace_fragment:nY,colorspace_pars_fragment:sY,envmap_fragment:iY,envmap_common_pars_fragment:oY,envmap_pars_fragment:aY,envmap_pars_vertex:rY,envmap_physical_pars_fragment:XX,envmap_vertex:tY,fog_vertex:eY,fog_pars_vertex:JX,fog_fragment:QX,fog_pars_fragment:$X,gradientmap_pars_fragment:ZX,lightmap_pars_fragment:KX,lights_lambert_fragment:WX,lights_lambert_pars_fragment:HX,lights_pars_begin:YX,lights_toon_fragment:UX,lights_toon_pars_fragment:GX,lights_phong_fragment:NX,lights_phong_pars_fragment:EX,lights_physical_fragment:qX,lights_physical_pars_fragment:FX,lights_fragment_begin:DX,lights_fragment_maps:OX,lights_fragment_end:RX,lightprobes_pars_fragment:MX,logdepthbuf_fragment:kX,logdepthbuf_pars_fragment:LX,logdepthbuf_pars_vertex:VX,logdepthbuf_vertex:BX,map_fragment:zX,map_pars_fragment:IX,map_particle_fragment:AX,map_particle_pars_fragment:_X,metalnessmap_fragment:CX,metalnessmap_pars_fragment:PX,morphinstance_vertex:wX,morphcolor_vertex:TX,morphnormal_vertex:SX,morphtarget_pars_vertex:jX,morphtarget_vertex:yX,normal_fragment_begin:vX,normal_fragment_maps:fX,normal_pars_fragment:hX,normal_pars_vertex:bX,normal_vertex:xX,normalmap_pars_fragment:gX,clearcoat_normal_fragment_begin:pX,clearcoat_normal_fragment_maps:mX,clearcoat_pars_fragment:lX,iridescence_pars_fragment:dX,opaque_fragment:uX,packing:cX,premultiplied_alpha_fragment:nX,project_vertex:sX,dithering_fragment:iX,dithering_pars_fragment:oX,roughnessmap_fragment:aX,roughnessmap_pars_fragment:rX,shadowmap_pars_fragment:tX,shadowmap_pars_vertex:eX,shadowmap_vertex:JU,shadowmask_pars_fragment:QU,skinbase_vertex:$U,skinning_pars_vertex:ZU,skinning_vertex:KU,skinnormal_vertex:WU,specularmap_fragment:HU,specularmap_pars_fragment:YU,tonemapping_fragment:XU,tonemapping_pars_fragment:UU,transmission_fragment:GU,transmission_pars_fragment:NU,uv_pars_fragment:EU,uv_pars_vertex:qU,uv_vertex:FU,worldpos_vertex:DU,background_vert:OU,background_frag:RU,backgroundCube_vert:MU,backgroundCube_frag:kU,cube_vert:LU,cube_frag:VU,depth_vert:BU,depth_frag:zU,distance_vert:IU,distance_frag:AU,equirect_vert:_U,equirect_frag:CU,linedashed_vert:PU,linedashed_frag:wU,meshbasic_vert:TU,meshbasic_frag:SU,meshlambert_vert:jU,meshlambert_frag:yU,meshmatcap_vert:vU,meshmatcap_frag:fU,meshnormal_vert:hU,meshnormal_frag:bU,meshphong_vert:xU,meshphong_frag:gU,meshphysical_vert:pU,meshphysical_frag:mU,meshtoon_vert:lU,meshtoon_frag:dU,points_vert:uU,points_frag:cU,shadow_vert:nU,shadow_frag:sU,sprite_vert:iU,sprite_frag:oU},O0={common:{diffuse:{value:new o0(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new m0},alphaMap:{value:null},alphaMapTransform:{value:new m0},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new m0}},envmap:{envMap:{value:null},envMapRotation:{value:new m0},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:0.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new m0}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new m0}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new m0},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new m0},normalScale:{value:new Y0(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new m0},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new m0}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new m0}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new m0}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:0.00025},fogNear:{value:1},fogFar:{value:2000},fogColor:{value:new o0(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new o0(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new m0},alphaTest:{value:0},uvTransform:{value:new m0}},sprite:{diffuse:{value:new o0(16777215)},opacity:{value:1},center:{value:new Y0(0.5,0.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new m0},alphaMap:{value:null},alphaMapTransform:{value:new m0},alphaTest:{value:0}}},E9={basic:{uniforms:fJ([O0.common,O0.specularmap,O0.envmap,O0.aomap,O0.lightmap,O0.fog]),vertexShader:s0.meshbasic_vert,fragmentShader:s0.meshbasic_frag},lambert:{uniforms:fJ([O0.common,O0.specularmap,O0.envmap,O0.aomap,O0.lightmap,O0.emissivemap,O0.bumpmap,O0.normalmap,O0.displacementmap,O0.fog,O0.lights,{emissive:{value:new o0(0)},envMapIntensity:{value:1}}]),vertexShader:s0.meshlambert_vert,fragmentShader:s0.meshlambert_frag},phong:{uniforms:fJ([O0.common,O0.specularmap,O0.envmap,O0.aomap,O0.lightmap,O0.emissivemap,O0.bumpmap,O0.normalmap,O0.displacementmap,O0.fog,O0.lights,{emissive:{value:new o0(0)},specular:{value:new o0(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:s0.meshphong_vert,fragmentShader:s0.meshphong_frag},standard:{uniforms:fJ([O0.common,O0.envmap,O0.aomap,O0.lightmap,O0.emissivemap,O0.bumpmap,O0.normalmap,O0.displacementmap,O0.roughnessmap,O0.metalnessmap,O0.fog,O0.lights,{emissive:{value:new o0(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:s0.meshphysical_vert,fragmentShader:s0.meshphysical_frag},toon:{uniforms:fJ([O0.common,O0.aomap,O0.lightmap,O0.emissivemap,O0.bumpmap,O0.normalmap,O0.displacementmap,O0.gradientmap,O0.fog,O0.lights,{emissive:{value:new o0(0)}}]),vertexShader:s0.meshtoon_vert,fragmentShader:s0.meshtoon_frag},matcap:{uniforms:fJ([O0.common,O0.bumpmap,O0.normalmap,O0.displacementmap,O0.fog,{matcap:{value:null}}]),vertexShader:s0.meshmatcap_vert,fragmentShader:s0.meshmatcap_frag},points:{uniforms:fJ([O0.points,O0.fog]),vertexShader:s0.points_vert,fragmentShader:s0.points_frag},dashed:{uniforms:fJ([O0.common,O0.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:s0.linedashed_vert,fragmentShader:s0.linedashed_frag},depth:{uniforms:fJ([O0.common,O0.displacementmap]),vertexShader:s0.depth_vert,fragmentShader:s0.depth_frag},normal:{uniforms:fJ([O0.common,O0.bumpmap,O0.normalmap,O0.displacementmap,{opacity:{value:1}}]),vertexShader:s0.meshnormal_vert,fragmentShader:s0.meshnormal_frag},sprite:{uniforms:fJ([O0.sprite,O0.fog]),vertexShader:s0.sprite_vert,fragmentShader:s0.sprite_frag},background:{uniforms:{uvTransform:{value:new m0},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:s0.background_vert,fragmentShader:s0.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new m0}},vertexShader:s0.backgroundCube_vert,fragmentShader:s0.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:s0.cube_vert,fragmentShader:s0.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:s0.equirect_vert,fragmentShader:s0.equirect_frag},distance:{uniforms:fJ([O0.common,O0.displacementmap,{referencePosition:{value:new j},nearDistance:{value:1},farDistance:{value:1000}}]),vertexShader:s0.distance_vert,fragmentShader:s0.distance_frag},shadow:{uniforms:fJ([O0.lights,O0.fog,{color:{value:new o0(0)},opacity:{value:1}}]),vertexShader:s0.shadow_vert,fragmentShader:s0.shadow_frag}};E9.physical={uniforms:fJ([E9.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new m0},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new m0},clearcoatNormalScale:{value:new Y0(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new m0},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new m0},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new m0},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new m0},sheen:{value:0},sheenColor:{value:new o0(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new m0},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new m0},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new m0},transmissionSamplerSize:{value:new Y0},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new m0},attenuationDistance:{value:0},attenuationColor:{value:new o0(0)},specularColor:{value:new o0(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new m0},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new m0},anisotropyVector:{value:new Y0},anisotropyMap:{value:null},anisotropyMapTransform:{value:new m0}}]),vertexShader:s0.meshphysical_vert,fragmentShader:s0.meshphysical_frag};var B6={r:0,b:0,g:0},aU=new JJ,TW=new m0;TW.set(-1,0,0,0,1,0,0,0,1);function rU(J,Q,$,Z,K,W){let H=new o0(0),Y=K===!0?0:1,X,U,N=null,E=0,G=null;function D(z){let B=z.isScene===!0?z.background:null;if(B&&B.isTexture){let V=z.backgroundBlurriness>0;B=Q.get(B,V)}return B}function R(z){let B=!1,V=D(z);if(V===null)F(H,Y);else if(V&&V.isColor)F(V,1),B=!0;let _=J.xr.getEnvironmentBlendMode();if(_==="additive")$.buffers.color.setClear(0,0,0,1,W);else if(_==="alpha-blend")$.buffers.color.setClear(0,0,0,0,W);if(J.autoClear||B)$.buffers.depth.setTest(!0),$.buffers.depth.setMask(!0),$.buffers.color.setMask(!0),J.clear(J.autoClearColor,J.autoClearDepth,J.autoClearStencil)}function k(z,B){let V=D(B);if(V&&V.isCubeTexture){if(U===void 0)U=new xJ(new K9(1,1,1),new A9({name:"BackgroundCubeMaterial",uniforms:H8(E9.backgroundCube.uniforms),vertexShader:E9.backgroundCube.vertexShader,fragmentShader:E9.backgroundCube.fragmentShader,side:pJ,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),U.geometry.deleteAttribute("normal"),U.geometry.deleteAttribute("uv"),U.onBeforeRender=function(_,C,O){this.matrixWorld.copyPosition(O.matrixWorld)},Object.defineProperty(U.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),Z.update(U);if(U.material.uniforms.envMap.value=V,U.material.uniforms.backgroundBlurriness.value=B.backgroundBlurriness,U.material.uniforms.backgroundIntensity.value=B.backgroundIntensity,U.material.uniforms.backgroundRotation.value.setFromMatrix4(aU.makeRotationFromEuler(B.backgroundRotation)).transpose(),V.isRenderTargetTexture===!1)U.material.uniforms.backgroundRotation.value.premultiply(TW);if(U.material.toneMapped=e0.getTransfer(V.colorSpace)!==NJ,N!==V||E!==V.version||G!==J.toneMapping)U.material.needsUpdate=!0,N=V,E=V.version,G=J.toneMapping;U.layers.enableAll(),z.unshift(U,U.geometry,U.material,0,0,null)}else if(V&&V.isTexture){if(X===void 0)X=new xJ(new W8(2,2),new A9({name:"BackgroundMaterial",uniforms:H8(E9.background.uniforms),vertexShader:E9.background.vertexShader,fragmentShader:E9.background.fragmentShader,side:P8,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),X.geometry.deleteAttribute("normal"),Object.defineProperty(X.material,"map",{get:function(){return this.uniforms.t2D.value}}),Z.update(X);if(X.material.uniforms.t2D.value=V,X.material.uniforms.backgroundIntensity.value=B.backgroundIntensity,X.material.toneMapped=e0.getTransfer(V.colorSpace)!==NJ,V.matrixAutoUpdate===!0)V.updateMatrix();if(X.material.uniforms.uvTransform.value.copy(V.matrix),N!==V||E!==V.version||G!==J.toneMapping)X.material.needsUpdate=!0,N=V,E=V.version,G=J.toneMapping;X.layers.enableAll(),z.unshift(X,X.geometry,X.material,0,0,null)}}function F(z,B){z.getRGB(B6,C$(J)),$.buffers.color.setClear(B6.r,B6.g,B6.b,B,W)}function q(){if(U!==void 0)U.geometry.dispose(),U.material.dispose(),U=void 0;if(X!==void 0)X.geometry.dispose(),X.material.dispose(),X=void 0}return{getClearColor:function(){return H},setClearColor:function(z,B=1){H.set(z),Y=B,F(H,Y)},getClearAlpha:function(){return Y},setClearAlpha:function(z){Y=z,F(H,Y)},render:R,addToRenderList:k,dispose:q}}function tU(J,Q){let $=J.getParameter(J.MAX_VERTEX_ATTRIBS),Z={},K=G(null),W=K,H=!1;function Y(S,p,a,w,c){let n=!1,x=E(S,w,a,p);if(W!==x)W=x,U(W.object);if(n=D(S,w,a,c),n)R(S,w,a,c);if(c!==null)Q.update(c,J.ELEMENT_ARRAY_BUFFER);if(n||H){if(H=!1,V(S,p,a,w),c!==null)J.bindBuffer(J.ELEMENT_ARRAY_BUFFER,Q.get(c).buffer)}}function X(){return J.createVertexArray()}function U(S){return J.bindVertexArray(S)}function N(S){return J.deleteVertexArray(S)}function E(S,p,a,w){let c=w.wireframe===!0,n=Z[p.id];if(n===void 0)n={},Z[p.id]=n;let x=S.isInstancedMesh===!0?S.id:0,K0=n[x];if(K0===void 0)K0={},n[x]=K0;let d=K0[a.id];if(d===void 0)d={},K0[a.id]=d;let r=d[c];if(r===void 0)r=G(X()),d[c]=r;return r}function G(S){let p=[],a=[],w=[];for(let c=0;c<$;c++)p[c]=0,a[c]=0,w[c]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:p,enabledAttributes:a,attributeDivisors:w,object:S,attributes:{},index:null}}function D(S,p,a,w){let c=W.attributes,n=p.attributes,x=0,K0=a.getAttributes();for(let d in K0)if(K0[d].location>=0){let Q0=c[d],B0=n[d];if(B0===void 0){if(d==="instanceMatrix"&&S.instanceMatrix)B0=S.instanceMatrix;if(d==="instanceColor"&&S.instanceColor)B0=S.instanceColor}if(Q0===void 0)return!0;if(Q0.attribute!==B0)return!0;if(B0&&Q0.data!==B0.data)return!0;x++}if(W.attributesNum!==x)return!0;if(W.index!==w)return!0;return!1}function R(S,p,a,w){let c={},n=p.attributes,x=0,K0=a.getAttributes();for(let d in K0)if(K0[d].location>=0){let Q0=n[d];if(Q0===void 0){if(d==="instanceMatrix"&&S.instanceMatrix)Q0=S.instanceMatrix;if(d==="instanceColor"&&S.instanceColor)Q0=S.instanceColor}let B0={};if(B0.attribute=Q0,Q0&&Q0.data)B0.data=Q0.data;c[d]=B0,x++}W.attributes=c,W.attributesNum=x,W.index=w}function k(){let S=W.newAttributes;for(let p=0,a=S.length;p<a;p++)S[p]=0}function F(S){q(S,0)}function q(S,p){let{newAttributes:a,enabledAttributes:w,attributeDivisors:c}=W;if(a[S]=1,w[S]===0)J.enableVertexAttribArray(S),w[S]=1;if(c[S]!==p)J.vertexAttribDivisor(S,p),c[S]=p}function z(){let{newAttributes:S,enabledAttributes:p}=W;for(let a=0,w=p.length;a<w;a++)if(p[a]!==S[a])J.disableVertexAttribArray(a),p[a]=0}function B(S,p,a,w,c,n,x){if(x===!0)J.vertexAttribIPointer(S,p,a,c,n);else J.vertexAttribPointer(S,p,a,w,c,n)}function V(S,p,a,w){k();let c=w.attributes,n=a.getAttributes(),x=p.defaultAttributeValues;for(let K0 in n){let d=n[K0];if(d.location>=0){let r=c[K0];if(r===void 0){if(K0==="instanceMatrix"&&S.instanceMatrix)r=S.instanceMatrix;if(K0==="instanceColor"&&S.instanceColor)r=S.instanceColor}if(r!==void 0){let{normalized:Q0,itemSize:B0}=r,i=Q.get(r);if(i===void 0)continue;let{buffer:$0,type:I0,bytesPerElement:y0}=i,v0=I0===J.INT||I0===J.UNSIGNED_INT||r.gpuType===MQ;if(r.isInterleavedBufferAttribute){let L0=r.data,$J=L0.isInterleavedBuffer===!0?L0.stride:L0.itemSize,c0=r.offset;if(L0.isInstancedInterleavedBuffer||L0.isInstancedBufferAttribute){for(let x0=0;x0<d.locationSize;x0++)q(d.location+x0,L0.meshPerAttribute);if(S.isInstancedMesh!==!0&&w._maxInstanceCount===void 0)w._maxInstanceCount=L0.meshPerAttribute*L0.count}else for(let x0=0;x0<d.locationSize;x0++)F(d.location+x0);J.bindBuffer(J.ARRAY_BUFFER,$0);for(let x0=0;x0<d.locationSize;x0++)B(d.location+x0,B0/d.locationSize,I0,Q0,$J*y0,(c0+B0/d.locationSize*x0)*y0,v0)}else{if(r.isInstancedBufferAttribute){for(let L0=0;L0<d.locationSize;L0++)q(d.location+L0,r.meshPerAttribute);if(S.isInstancedMesh!==!0&&w._maxInstanceCount===void 0)w._maxInstanceCount=r.meshPerAttribute*r.count}else for(let L0=0;L0<d.locationSize;L0++)F(d.location+L0);J.bindBuffer(J.ARRAY_BUFFER,$0);for(let L0=0;L0<d.locationSize;L0++)B(d.location+L0,B0/d.locationSize,I0,Q0,B0*y0,B0/d.locationSize*L0*y0,v0)}}else if(x!==void 0){let Q0=x[K0];if(Q0!==void 0)switch(Q0.length){case 2:J.vertexAttrib2fv(d.location,Q0);break;case 3:J.vertexAttrib3fv(d.location,Q0);break;case 4:J.vertexAttrib4fv(d.location,Q0);break;default:J.vertexAttrib1fv(d.location,Q0)}}}}z()}function _(){P();for(let S in Z){let p=Z[S];for(let a in p){let w=p[a];for(let c in w){let n=w[c];for(let x in n)N(n[x].object),delete n[x];delete w[c]}}delete Z[S]}}function C(S){if(Z[S.id]===void 0)return;let p=Z[S.id];for(let a in p){let w=p[a];for(let c in w){let n=w[c];for(let x in n)N(n[x].object),delete n[x];delete w[c]}}delete Z[S.id]}function O(S){for(let p in Z){let a=Z[p];for(let w in a){let c=a[w];if(c[S.id]===void 0)continue;let n=c[S.id];for(let x in n)N(n[x].object),delete n[x];delete c[S.id]}}}function I(S){for(let p in Z){let a=Z[p],w=S.isInstancedMesh===!0?S.id:0,c=a[w];if(c===void 0)continue;for(let n in c){let x=c[n];for(let K0 in x)N(x[K0].object),delete x[K0];delete c[n]}if(delete a[w],Object.keys(a).length===0)delete Z[p]}}function P(){if(f(),H=!0,W===K)return;W=K,U(W.object)}function f(){K.geometry=null,K.program=null,K.wireframe=!1}return{setup:Y,reset:P,resetDefaultState:f,dispose:_,releaseStatesOfGeometry:C,releaseStatesOfObject:I,releaseStatesOfProgram:O,initAttributes:k,enableAttribute:F,disableUnusedAttributes:z}}function eU(J,Q,$){let Z;function K(X){Z=X}function W(X,U){J.drawArrays(Z,X,U),$.update(U,Z,1)}function H(X,U,N){if(N===0)return;J.drawArraysInstanced(Z,X,U,N),$.update(U,Z,N)}function Y(X,U,N){if(N===0)return;Q.get("WEBGL_multi_draw").multiDrawArraysWEBGL(Z,X,0,U,0,N);let G=0;for(let D=0;D<N;D++)G+=U[D];$.update(G,Z,1)}this.setMode=K,this.render=W,this.renderInstances=H,this.renderMultiDraw=Y}function JG(J,Q,$,Z){let K;function W(){if(K!==void 0)return K;if(Q.has("EXT_texture_filter_anisotropic")===!0){let O=Q.get("EXT_texture_filter_anisotropic");K=J.getParameter(O.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else K=0;return K}function H(O){if(O!==z9&&Z.convert(O)!==J.getParameter(J.IMPLEMENTATION_COLOR_READ_FORMAT))return!1;return!0}function Y(O){let I=O===G9&&(Q.has("EXT_color_buffer_half_float")||Q.has("EXT_color_buffer_float"));if(O!==$9&&O!==B9&&!I&&Z.convert(O)!==J.getParameter(J.IMPLEMENTATION_COLOR_READ_TYPE))return!1;return!0}function X(O){if(O==="highp"){if(J.getShaderPrecisionFormat(J.VERTEX_SHADER,J.HIGH_FLOAT).precision>0&&J.getShaderPrecisionFormat(J.FRAGMENT_SHADER,J.HIGH_FLOAT).precision>0)return"highp";O="mediump"}if(O==="mediump"){if(J.getShaderPrecisionFormat(J.VERTEX_SHADER,J.MEDIUM_FLOAT).precision>0&&J.getShaderPrecisionFormat(J.FRAGMENT_SHADER,J.MEDIUM_FLOAT).precision>0)return"mediump"}return"lowp"}let U=$.precision!==void 0?$.precision:"highp",N=X(U);if(N!==U)T0("WebGLRenderer:",U,"not supported, using",N,"instead."),U=N;let E=$.reversedDepthBuffer===!0&&Q.has("EXT_clip_control"),G=$.logarithmicDepthBuffer===!0&&E===!1;if($.reversedDepthBuffer===!0&&E===!1)T0("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.");if($.logarithmicDepthBuffer===!0&&E===!0)T0("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let D=J.getParameter(J.MAX_TEXTURE_IMAGE_UNITS),R=J.getParameter(J.MAX_VERTEX_TEXTURE_IMAGE_UNITS),k=J.getParameter(J.MAX_TEXTURE_SIZE),F=J.getParameter(J.MAX_CUBE_MAP_TEXTURE_SIZE),q=J.getParameter(J.MAX_VERTEX_ATTRIBS),z=J.getParameter(J.MAX_VERTEX_UNIFORM_VECTORS),B=J.getParameter(J.MAX_VARYING_VECTORS),V=J.getParameter(J.MAX_FRAGMENT_UNIFORM_VECTORS),_=J.getParameter(J.MAX_SAMPLES),C=J.getParameter(J.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:W,getMaxPrecision:X,textureFormatReadable:H,textureTypeReadable:Y,precision:U,logarithmicDepthBuffer:G,reversedDepthBuffer:E,maxTextures:D,maxVertexTextures:R,maxTextureSize:k,maxCubemapSize:F,maxAttributes:q,maxVertexUniforms:z,maxVaryings:B,maxFragmentUniforms:V,maxSamples:_,samples:C}}function QG(J){let Q=this,$=null,Z=0,K=!1,W=!1,H=new H9,Y=new m0,X={value:null,needsUpdate:!1};this.uniform=X,this.numPlanes=0,this.numIntersection=0,this.init=function(E,G){let D=E.length!==0||G||Z!==0||K;return K=G,Z=E.length,D},this.beginShadows=function(){W=!0,N(null)},this.endShadows=function(){W=!1},this.setGlobalState=function(E,G){$=N(E,G,0)},this.setState=function(E,G,D){let{clippingPlanes:R,clipIntersection:k,clipShadows:F}=E,q=J.get(E);if(!K||R===null||R.length===0||W&&!F)if(W)N(null);else U();else{let z=W?0:Z,B=z*4,V=q.clippingState||null;X.value=V,V=N(R,G,B,D);for(let _=0;_!==B;++_)V[_]=$[_];q.clippingState=V,this.numIntersection=k?this.numPlanes:0,this.numPlanes+=z}};function U(){if(X.value!==$)X.value=$,X.needsUpdate=Z>0;Q.numPlanes=Z,Q.numIntersection=0}function N(E,G,D,R){let k=E!==null?E.length:0,F=null;if(k!==0){if(F=X.value,R!==!0||F===null){let q=D+k*4,z=G.matrixWorldInverse;if(Y.getNormalMatrix(z),F===null||F.length<q)F=new Float32Array(q);for(let B=0,V=D;B!==k;++B,V+=4)H.copy(E[B]).applyMatrix4(z,Y),H.normal.toArray(F,V),F[V+3]=H.constant}X.value=F,X.needsUpdate=!0}return Q.numPlanes=k,Q.numIntersection=0,F}}class A6 extends oJ{constructor(J=1,Q={}){super(J,J,Q);this.isWebGLCubeRenderTarget=!0;let $={width:J,height:J,depth:1},Z=[$,$,$,$,$,$];this.texture=new U6(Z),this._setTextureOptions(Q),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(J,Q){this.texture.type=Q.type,this.texture.colorSpace=Q.colorSpace,this.texture.generateMipmaps=Q.generateMipmaps,this.texture.minFilter=Q.minFilter,this.texture.magFilter=Q.magFilter;let $={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},Z=new K9(5,5,5),K=new A9({name:"CubemapFromEquirect",uniforms:H8($.uniforms),vertexShader:$.vertexShader,fragmentShader:$.fragmentShader,side:pJ,blending:J8});K.uniforms.tEquirect.value=Q;let W=new xJ(Z,K),H=Q.minFilter;if(Q.minFilter===y9)Q.minFilter=iJ;return new X7(1,10,this).update(J,W),Q.minFilter=H,W.geometry.dispose(),W.material.dispose(),this}clear(J,Q=!0,$=!0,Z=!0){let K=J.getRenderTarget();for(let W=0;W<6;W++)J.setRenderTarget(this,W),J.clear(Q,$,Z);J.setRenderTarget(K)}}var XW=256,$G=3,ZG=20,SW=256,jW=16,KG=3,WG=new j,HG=new o0;class I6{constructor(J){this._renderer=J,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new X7(1,10,null),this._boxMesh=new xJ(new K9(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(J,Q=0,$=0.1,Z=100,K={}){let{size:W=256,position:H=WG}=K,Y=this._renderer;this._setSize(W);let X=this._allocateTarget(),U=this._getSourceTarget(!0);if(Q>0)U.texture.mipmapsAutoUpdate=!1;let{autoClear:N,autoClearColor:E,autoClearDepth:G,autoClearStencil:D}=Y,R=J.background;if(Y.autoClear=!0,Y.autoClearColor=!0,Y.autoClearDepth=!0,Y.autoClearStencil=!0,R===null)J.background=Y.getClearColor(HG);let k=new X7($,Z,U);if(k.position.copy(H),k.update(Y,J),Y.autoClear=N,Y.autoClearColor=E,Y.autoClearDepth=G,Y.autoClearStencil=D,J.background=R,Q>0)U.texture.mipmapsAutoUpdate=!0,this._blur(X,Q);return this._applyPMREM(X),X}fromEquirectangular(J,Q=null){return this._fromTexture(J,Q)}fromCubemap(J,Q=null){return this._fromTexture(J,Q)}compileCubemapShader(){if(this._cubemapMaterial===null)this._cubemapMaterial=NW(),this._compileMaterial(this._cubemapMaterial)}compileEquirectangularShader(){if(this._equirectMaterial===null)this._equirectMaterial=GW(),this._compileMaterial(this._equirectMaterial)}dispose(){if(this._sourceTarget!==null)this._sourceTarget.dispose();if(this._cubemapMaterial!==null)this._cubemapMaterial.dispose();if(this._equirectMaterial!==null)this._equirectMaterial.dispose();if(this._blurMaterial!==null)this._blurMaterial.dispose();if(this._ggxMaterial!==null)this._ggxMaterial.dispose();if(this._integrationMaterial!==null)this._integrationMaterial.dispose();this._boxMesh.geometry.dispose()}static lodToRoughness(J,Q){return Q>0?1-Math.sqrt(1-J/Q):0}_setSize(J){this._cubeSize=Math.max(XW,lK(J))}_fromTexture(J,Q){if(J.mapping===r8||J.mapping===T8)this._setSize(J.image.length===0?XW:J.image[0].width||J.image[0].image.width);else this._setSize(J.image.width/4);let $=Q||this._allocateTarget();return this._textureToCubemap(J),this._applyPMREM($),$}_allocateTarget(){let J=this._cubeSize,Q=UW(J,!1,!1),$=Math.log2(J)-$G;for(let Z=0;Z<=$;Z++)Q.texture.mipmaps.push({width:J>>Z,height:J>>Z});return Q.texture.name="PMREM",Q.texture.isPMREMTexture=!0,Q}_getSourceTarget(J=!1){let Q=this._cubeSize,$=this._sourceTarget;if($===null||$.width!==Q||J&&$.depthBuffer===!1){if($!==null)$.dispose();this._sourceTarget=UW(Q,!0,J)}return this._sourceTarget}_compileMaterial(J){this._boxMesh.material=J,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(J,Q,$){let Z=this._boxMesh,K=this._cubeCamera;Z.material=$,K.renderTarget=J,K.activeMipmapLevel=Q;let W=J.width>>Q;J.viewport.set(0,0,W,W),K.update(this._renderer,Z),J.viewport.set(0,0,J.width,J.height)}_textureToCubemap(J){let Q;if(J.mapping===r8||J.mapping===T8){if(this._cubemapMaterial===null)this._cubemapMaterial=NW();Q=this._cubemapMaterial,Q.uniforms.flipEnvMap.value=J.isRenderTargetTexture===!1?-1:1}else{if(this._equirectMaterial===null)this._equirectMaterial=GW();Q=this._equirectMaterial}Q.uniforms.envMap.value=J,this._renderCube(this._getSourceTarget(),0,Q)}_applyPMREM(J){if(this._ggxMaterial===null)this._ggxMaterial=YG(),this._integrationMaterial=XG();let Q=this._cubeSize,$=J.texture.mipmaps.length-1,Z=this._ggxMaterial.uniforms;Z.envMap.value=this._sourceTarget.texture;let K=this._integrationMaterial.uniforms;K.envMap.value=this._sourceTarget.texture,K.sourceLod.value=Math.log2(Q/jW);for(let W=0;W<=$;W++){let H=I6.lodToRoughness(W,$);if(W>$-KG)K.roughness.value=H,this._renderCube(J,W,this._integrationMaterial);else{let Y=H>0?Math.log2(Q)+0.5*Math.log2(6/(SW*Math.pow(H,4)))+0.5:0;Z.roughness.value=H,Z.lodBias.value=Y,this._renderCube(J,W,this._ggxMaterial)}}}_blur(J,Q){if(this._blurMaterial===null)this._blurMaterial=UG();let $=this._blurMaterial,Z=$.uniforms,K=this._sourceTarget;Z.sigma.value=Math.min(Q,Math.PI)/Math.SQRT2,Z.envMap.value=K.texture,this._renderCube(J,0,$),Z.envMap.value=J.texture,this._renderCube(K,0,$)}}function UW(J,Q,$){return new A6(J,{minFilter:y9,generateMipmaps:Q,type:G9,colorSpace:$$,depthBuffer:$})}function E7(J,Q,$){return new A9({name:J,uniforms:Q,vertexShader:s0.cube_vert,fragmentShader:$,side:pJ,blending:J8,depthTest:!1,depthWrite:!1})}function YG(){return E7("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${SW}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function XG(){return E7("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:jW}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function UG(){return E7("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${ZG}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function GW(){return E7("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function NW(){return E7("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function GG(J){let Q=new WeakMap,$=new WeakMap,Z=null;function K(G,D=!1){if(G===null||G===void 0)return null;if(D)return H(G);return W(G)}function W(G){if(G&&G.isTexture){let D=G.mapping;if(D===u7||D===c7)if(Q.has(G)){let R=Q.get(G).texture;return Y(R,G.mapping)}else{let R=G.image;if(R&&R.height>0){let k=new A6(R.height);return k.fromEquirectangularTexture(J,G),Q.set(G,k),G.addEventListener("dispose",U),Y(k.texture,G.mapping)}else return null}}return G}function H(G){if(G&&G.isTexture&&G.isPMREMTexture!==!0){let D=G.mapping,R=D===u7||D===c7,k=D===r8||D===T8;if(R||k){let F=$.get(G),q=F!==void 0?F.texture.pmremVersion:0;if(G.isRenderTargetTexture&&G.pmremVersion!==q){if(Z===null)Z=new I6(J);return F=R?Z.fromEquirectangular(G,F):Z.fromCubemap(G,F),F.texture.pmremVersion=G.pmremVersion,$.set(G,F),F.texture}else if(F!==void 0)return F.texture;else{let z=G.image;if(R&&z&&z.height>0||k&&z&&X(z)){if(Z===null)Z=new I6(J);return F=R?Z.fromEquirectangular(G):Z.fromCubemap(G),F.texture.pmremVersion=G.pmremVersion,$.set(G,F),G.addEventListener("dispose",N),F.texture}else return null}}}return G}function Y(G,D){if(D===u7)G.mapping=r8;else if(D===c7)G.mapping=T8;return G}function X(G){let D=0,R=6;for(let k=0;k<R;k++)if(G[k]!==void 0)D++;return D===R}function U(G){let D=G.target;D.removeEventListener("dispose",U);let R=Q.get(D);if(R!==void 0)Q.delete(D),R.dispose()}function N(G){let D=G.target;D.removeEventListener("dispose",N);let R=$.get(D);if(R!==void 0)$.delete(D),R.dispose()}function E(){if(Q=new WeakMap,$=new WeakMap,Z!==null)Z.dispose(),Z=null}return{get:K,dispose:E}}function NG(J){let Q={};function $(Z){if(Q[Z]!==void 0)return Q[Z];let K=J.getExtension(Z);return Q[Z]=K,K}return{has:function(Z){return $(Z)!==null},init:function(){$("EXT_color_buffer_float"),$("WEBGL_clip_cull_distance"),$("OES_texture_float_linear"),$("EXT_color_buffer_half_float"),$("WEBGL_multisampled_render_to_texture"),$("WEBGL_render_shared_exponent")},get:function(Z){let K=$(Z);if(K===null)l8("WebGLRenderer: "+Z+" extension not supported.");return K}}}function EG(J,Q,$,Z){let K={},W=new WeakMap,H=new FinalizationRegistry((R)=>delete K[R]);function Y(R){X(R.target)}function X(R){if(R.index!==null)Q.remove(R.index);for(let F in R.attributes)Q.remove(R.attributes[F]);R.removeEventListener("dispose",Y),delete K[R.id],H.unregister(R);let k=W.get(R);if(k)Q.remove(k),W.delete(R);if(Z.releaseStatesOfGeometry(R),R.isInstancedBufferGeometry===!0)delete R._maxInstanceCount;$.memory.geometries--}function U(R,k){if(K[k.id]!==void 0)return k;return k.addEventListener("dispose",Y),K[k.id]=new WeakRef(k),H.register(k,k.id,k),$.memory.geometries++,k}function N(R){let k=R.attributes;for(let F in k)Q.update(k[F],J.ARRAY_BUFFER)}function E(R){let k=R.index,F=R.attributes.position,q=0;if(F===void 0)return;let z=k!==null?k.array.length:F.array.length/3-1,V=new(F.count>=65535?W6:K6)(Math.ceil(z/3)*6,1),_=V.array;if(k!==null){let O=k.array;q=k.version;for(let I=0,P=0;I<z;I+=3){let f=O[I+0],S=O[I+1],p=O[I+2];_[P++]=f,_[P++]=S,_[P++]=S,_[P++]=p,_[P++]=p,_[P++]=f}}else{q=F.version;for(let O=0,I=0;O<z;O+=3){let P=O+0,f=O+1,S=O+2;_[I++]=P,_[I++]=f,_[I++]=f,_[I++]=S,_[I++]=S,_[I++]=P}}V.version=q;let C=W.get(R);if(C)Q.remove(C);W.set(R,V)}function G(R){let k=W.get(R);if(k){let F=R.index;if(F!==null){if(k.version<F.version)E(R)}}else E(R);return W.get(R)}function D(){for(let R in K){let k=K[R].deref();if(k!==void 0)X(k)}}return{get:U,update:N,getWireframeAttribute:G,dispose:D}}function qG(J,Q,$){let Z;function K(E){Z=E}let W,H;function Y(E){W=E.type,H=E.bytesPerElement}function X(E,G){J.drawElements(Z,G,W,E*H),$.update(G,Z,1)}function U(E,G,D){if(D===0)return;J.drawElementsInstanced(Z,G,W,E*H,D),$.update(G,Z,D)}function N(E,G,D){if(D===0)return;Q.get("WEBGL_multi_draw").multiDrawElementsWEBGL(Z,G,0,W,E,0,D);let k=0;for(let F=0;F<D;F++)k+=G[F];$.update(k,Z,1)}this.setMode=K,this.setIndex=Y,this.render=X,this.renderInstances=U,this.renderMultiDraw=N}function FG(J){let Q={geometries:0,textures:0},$={frame:0,calls:0,triangles:0,points:0,lines:0};function Z(W,H,Y){switch($.calls++,H){case J.TRIANGLES:$.triangles+=Y*(W/3);break;case J.LINES:$.lines+=Y*(W/2);break;case J.LINE_STRIP:$.lines+=Y*(W-1);break;case J.LINE_LOOP:$.lines+=Y*W;break;case J.POINTS:$.points+=Y*W;break;default:g0("WebGLInfo: Unknown draw mode:",H);break}}function K(){$.calls=0,$.triangles=0,$.points=0,$.lines=0}return{memory:Q,render:$,programs:null,autoReset:!0,reset:K,update:Z}}function DG(J,Q,$){let Z=new WeakMap,K=new DJ;function W(H,Y,X){let U=H.morphTargetInfluences,N=Y.morphAttributes.position||Y.morphAttributes.normal||Y.morphAttributes.color,E=N!==void 0?N.length:0,G=Z.get(Y);if(G===void 0||G.count!==E){let P=function(){O.dispose(),Z.delete(Y),Y.removeEventListener("dispose",P)};if(G!==void 0)G.texture.dispose();let D=Y.morphAttributes.position!==void 0,R=Y.morphAttributes.normal!==void 0,k=Y.morphAttributes.color!==void 0,F=Y.morphAttributes.position||[],q=Y.morphAttributes.normal||[],z=Y.morphAttributes.color||[],B=0;if(D===!0)B=1;if(R===!0)B=2;if(k===!0)B=3;let V=Y.attributes.position.count*B,_=1;if(V>Q.maxTextureSize)_=Math.ceil(V/Q.maxTextureSize),V=Q.maxTextureSize;let C=new Float32Array(V*_*4*E),O=new $6(C,V,_,E);O.type=B9,O.needsUpdate=!0;let I=B*4;for(let f=0;f<E;f++){let S=F[f],p=q[f],a=z[f],w=V*_*4*f;for(let c=0;c<S.count;c++){let n=c*I;if(D===!0)K.fromBufferAttribute(S,c),C[w+n+0]=K.x,C[w+n+1]=K.y,C[w+n+2]=K.z,C[w+n+3]=0;if(R===!0)K.fromBufferAttribute(p,c),C[w+n+4]=K.x,C[w+n+5]=K.y,C[w+n+6]=K.z,C[w+n+7]=0;if(k===!0)K.fromBufferAttribute(a,c),C[w+n+8]=K.x,C[w+n+9]=K.y,C[w+n+10]=K.z,C[w+n+11]=a.itemSize===4?K.w:1}}G={count:E,texture:O,size:new Y0(V,_)},Z.set(Y,G),Y.addEventListener("dispose",P)}if(H.isInstancedMesh===!0&&H.morphTexture!==null)X.getUniforms().setValue(J,"morphTexture",H.morphTexture,$);else{let D=0;for(let k=0;k<U.length;k++)D+=U[k];let R=Y.morphTargetsRelative?1:1-D;X.getUniforms().setValue(J,"morphTargetBaseInfluence",R),X.getUniforms().setValue(J,"morphTargetInfluences",U)}X.getUniforms().setValue(J,"morphTargetsTexture",G.texture,$),X.getUniforms().setValue(J,"morphTargetsTextureSize",G.size)}return{update:W}}function OG(J,Q,$,Z,K){let W=new WeakMap;function H(U){let N=K.render.frame,E=U.geometry,G=Q.get(U,E);if(W.get(G)!==N)Q.update(G),W.set(G,N);if(U.isInstancedMesh){if(U.hasEventListener("dispose",X)===!1)U.addEventListener("dispose",X);if(W.get(U)!==N){if($.update(U.instanceMatrix,J.ARRAY_BUFFER),U.instanceColor!==null)$.update(U.instanceColor,J.ARRAY_BUFFER);W.set(U,N)}}if(U.isSkinnedMesh){let D=U.skeleton;if(W.get(D)!==N)D.update(),W.set(D,N)}return G}function Y(){W=new WeakMap}function X(U){let N=U.target;if(N.removeEventListener("dispose",X),Z.releaseStatesOfObject(N),$.remove(N.instanceMatrix),N.instanceColor!==null)$.remove(N.instanceColor)}return{update:H,dispose:Y}}var RG={[NQ]:"LINEAR_TONE_MAPPING",[EQ]:"REINHARD_TONE_MAPPING",[qQ]:"CINEON_TONE_MAPPING",[FQ]:"ACES_FILMIC_TONE_MAPPING",[OQ]:"AGX_TONE_MAPPING",[RQ]:"NEUTRAL_TONE_MAPPING",[DQ]:"CUSTOM_TONE_MAPPING"};function MG(J,Q,$,Z,K,W){let H=new oJ(Q,$,{type:J,depthBuffer:K,stencilBuffer:W,samples:Z?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),Y=null,X=null,U=null,N=new vJ;N.setAttribute("position",new HJ([-1,3,0,-1,-1,0,3,-1,0],3)),N.setAttribute("uv",new HJ([0,2,0,0,2,0],2));let E=new P$({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),G=new xJ(N,E),D=new V6(-1,1,1,-1,0,1),R=null,k=null,F=!1,q,z=null,B=[],V=!1;this.setSize=function(_,C){if(H.setSize(_,C),Y!==null)Y.setSize(_,C);if(X!==null)X.setSize(_,C);for(let O=0;O<B.length;O++){let I=B[O];if(I.setSize)I.setSize(_,C)}},this.setEffects=function(_){B=_,V=B.length>0&&B[0].isRenderPass===!0;let{width:C,height:O}=H;if(B.length>0&&Y===null)Y=new oJ(C,O,{type:G9,depthBuffer:!1,stencilBuffer:!1}),X=new oJ(C,O,{type:G9,depthBuffer:!1,stencilBuffer:!1});let I=K===!0&&B.some((P)=>P.needsDepthTexture===!0);if(I!==(H.depthTexture!==null)){if(I===!0&&U===null){if(U=new x9(C,O),W===!0)U.format=f9,U.type=Q8}H.dispose(),H.depthTexture=I?U:null,H.resolveDepthBuffer=I,H.storeMultisampledDepthBuffer=I}for(let P=0;P<B.length;P++){let f=B[P];if(f.setSize)f.setSize(C,O);if(I&&f.needsDepthTexture===!0&&f.setDepthTexture)f.setDepthTexture(U)}},this.begin=function(_,C){if(F)return!1;if(_.toneMapping===U9&&B.length===0)return!1;if(z=C,C!==null){let{width:O,height:I}=C;if(H.width!==O||H.height!==I)this.setSize(O,I)}if(V===!1)_.setRenderTarget(H);return q=_.toneMapping,_.toneMapping=U9,!0},this.hasRenderPass=function(){return V},this.end=function(_,C){_.toneMapping=q,F=!0;let O=H,I=Y;for(let P=0;P<B.length;P++){let f=B[P];if(f.enabled===!1)continue;if(f.render(_,I,O,C),f.needsSwap!==!1)O=I,I=I===Y?X:Y}if(R!==_.outputColorSpace||k!==_.toneMapping){if(R=_.outputColorSpace,k=_.toneMapping,E.defines={},e0.getTransfer(R)===NJ)E.defines.SRGB_TRANSFER="";let P=RG[k];if(P)E.defines[P]="";E.needsUpdate=!0}E.uniforms.tDiffuse.value=O.texture,_.setRenderTarget(z),_.render(G,D),z=null,F=!1},this.isCompositing=function(){return F},this.dispose=function(){if(H.dispose(),Y!==null)Y.dispose();if(X!==null)X.dispose();N.dispose(),E.dispose()}}var yW=new PJ,vW=new x9(1,1),fW=new N6(1),hW=new $6,bW=new q$,xW=new U6,EW=[],qW=[],FW=new Float32Array(16),DW=new Float32Array(9),OW=new Float32Array(4);function y8(J,Q,$){let Z=J[0];if(Z<=0||Z>0)return J;let K=Q*$,W=EW[K];if(W===void 0)W=new Float32Array(K),EW[K]=W;if(Q!==0){Z.toArray(W,0);for(let H=1,Y=0;H!==Q;++H)Y+=$,J[H].toArray(W,Y)}return W}function BJ(J,Q){if(J.length!==Q.length)return!1;for(let $=0,Z=J.length;$<Z;$++)if(J[$]!==Q[$])return!1;return!0}function zJ(J,Q){for(let $=0,Z=Q.length;$<Z;$++)J[$]=Q[$]}function _6(J,Q){let $=qW[Q];if($===void 0)$=new Int32Array(Q),qW[Q]=$;for(let Z=0;Z!==Q;++Z)$[Z]=J.allocateTextureUnit();return $}function kG(J,Q){let $=this.cache;if($[0]===Q)return;J.uniform1f(this.addr,Q),$[0]=Q}function LG(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y)J.uniform2f(this.addr,Q.x,Q.y),$[0]=Q.x,$[1]=Q.y}else{if(BJ($,Q))return;J.uniform2fv(this.addr,Q),zJ($,Q)}}function VG(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z)J.uniform3f(this.addr,Q.x,Q.y,Q.z),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z}else if(Q.r!==void 0){if($[0]!==Q.r||$[1]!==Q.g||$[2]!==Q.b)J.uniform3f(this.addr,Q.r,Q.g,Q.b),$[0]=Q.r,$[1]=Q.g,$[2]=Q.b}else{if(BJ($,Q))return;J.uniform3fv(this.addr,Q),zJ($,Q)}}function BG(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z||$[3]!==Q.w)J.uniform4f(this.addr,Q.x,Q.y,Q.z,Q.w),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z,$[3]=Q.w}else{if(BJ($,Q))return;J.uniform4fv(this.addr,Q),zJ($,Q)}}function zG(J,Q){let $=this.cache,Z=Q.elements;if(Z===void 0){if(BJ($,Q))return;J.uniformMatrix2fv(this.addr,!1,Q),zJ($,Q)}else{if(BJ($,Z))return;OW.set(Z),J.uniformMatrix2fv(this.addr,!1,OW),zJ($,Z)}}function IG(J,Q){let $=this.cache,Z=Q.elements;if(Z===void 0){if(BJ($,Q))return;J.uniformMatrix3fv(this.addr,!1,Q),zJ($,Q)}else{if(BJ($,Z))return;DW.set(Z),J.uniformMatrix3fv(this.addr,!1,DW),zJ($,Z)}}function AG(J,Q){let $=this.cache,Z=Q.elements;if(Z===void 0){if(BJ($,Q))return;J.uniformMatrix4fv(this.addr,!1,Q),zJ($,Q)}else{if(BJ($,Z))return;FW.set(Z),J.uniformMatrix4fv(this.addr,!1,FW),zJ($,Z)}}function _G(J,Q){let $=this.cache;if($[0]===Q)return;J.uniform1i(this.addr,Q),$[0]=Q}function CG(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y)J.uniform2i(this.addr,Q.x,Q.y),$[0]=Q.x,$[1]=Q.y}else{if(BJ($,Q))return;J.uniform2iv(this.addr,Q),zJ($,Q)}}function PG(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z)J.uniform3i(this.addr,Q.x,Q.y,Q.z),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z}else{if(BJ($,Q))return;J.uniform3iv(this.addr,Q),zJ($,Q)}}function wG(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z||$[3]!==Q.w)J.uniform4i(this.addr,Q.x,Q.y,Q.z,Q.w),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z,$[3]=Q.w}else{if(BJ($,Q))return;J.uniform4iv(this.addr,Q),zJ($,Q)}}function TG(J,Q){let $=this.cache;if($[0]===Q)return;J.uniform1ui(this.addr,Q),$[0]=Q}function SG(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y)J.uniform2ui(this.addr,Q.x,Q.y),$[0]=Q.x,$[1]=Q.y}else{if(BJ($,Q))return;J.uniform2uiv(this.addr,Q),zJ($,Q)}}function jG(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z)J.uniform3ui(this.addr,Q.x,Q.y,Q.z),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z}else{if(BJ($,Q))return;J.uniform3uiv(this.addr,Q),zJ($,Q)}}function yG(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z||$[3]!==Q.w)J.uniform4ui(this.addr,Q.x,Q.y,Q.z,Q.w),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z,$[3]=Q.w}else{if(BJ($,Q))return;J.uniform4uiv(this.addr,Q),zJ($,Q)}}function C6(J){if(J.version===0)J.compareFunction=H$,J.needsUpdate=!0;return J}function vG(J,Q,$){let Z=this.cache,K=$.allocateTextureUnit();if(Z[0]!==K)J.uniform1i(this.addr,K),Z[0]=K;let W;if(this.type===J.SAMPLER_2D_SHADOW)W=C6(vW);else W=yW;$.setTexture2D(Q||W,K)}function fG(J,Q,$){let Z=this.cache,K=$.allocateTextureUnit();if(Z[0]!==K)J.uniform1i(this.addr,K),Z[0]=K;$.setTexture3D(Q||bW,K)}function hG(J,Q,$){let Z=this.cache,K=$.allocateTextureUnit();if(Z[0]!==K)J.uniform1i(this.addr,K),Z[0]=K;let W;if(this.type===J.SAMPLER_CUBE_SHADOW)W=C6(fW);else W=xW;$.setTextureCube(Q||W,K)}function bG(J,Q,$){let Z=this.cache,K=$.allocateTextureUnit();if(Z[0]!==K)J.uniform1i(this.addr,K),Z[0]=K;$.setTexture2DArray(Q||hW,K)}function xG(J){switch(J){case 5126:return kG;case 35664:return LG;case 35665:return VG;case 35666:return BG;case 35674:return zG;case 35675:return IG;case 35676:return AG;case 5124:case 35670:return _G;case 35667:case 35671:return CG;case 35668:case 35672:return PG;case 35669:case 35673:return wG;case 5125:return TG;case 36294:return SG;case 36295:return jG;case 36296:return yG;case 35678:case 36198:case 36298:case 36306:case 35682:return vG;case 35679:case 36299:case 36307:return fG;case 35680:case 36300:case 36308:case 36293:return hG;case 36289:case 36303:case 36311:case 36292:return bG}}function gG(J,Q){J.uniform1fv(this.addr,Q)}function pG(J,Q){let $=y8(Q,this.size,2);J.uniform2fv(this.addr,$)}function mG(J,Q){let $=y8(Q,this.size,3);J.uniform3fv(this.addr,$)}function lG(J,Q){let $=y8(Q,this.size,4);J.uniform4fv(this.addr,$)}function dG(J,Q){let $=y8(Q,this.size,4);J.uniformMatrix2fv(this.addr,!1,$)}function uG(J,Q){let $=y8(Q,this.size,9);J.uniformMatrix3fv(this.addr,!1,$)}function cG(J,Q){let $=y8(Q,this.size,16);J.uniformMatrix4fv(this.addr,!1,$)}function nG(J,Q){J.uniform1iv(this.addr,Q)}function sG(J,Q){J.uniform2iv(this.addr,Q)}function iG(J,Q){J.uniform3iv(this.addr,Q)}function oG(J,Q){J.uniform4iv(this.addr,Q)}function aG(J,Q){J.uniform1uiv(this.addr,Q)}function rG(J,Q){J.uniform2uiv(this.addr,Q)}function tG(J,Q){J.uniform3uiv(this.addr,Q)}function eG(J,Q){J.uniform4uiv(this.addr,Q)}function JN(J,Q,$){let Z=this.cache,K=Q.length,W=_6($,K);if(!BJ(Z,W))J.uniform1iv(this.addr,W),zJ(Z,W);let H;if(this.type===J.SAMPLER_2D_SHADOW)H=C6(vW);else H=yW;for(let Y=0;Y!==K;++Y)$.setTexture2D(Q[Y]||H,W[Y])}function QN(J,Q,$){let Z=this.cache,K=Q.length,W=_6($,K);if(!BJ(Z,W))J.uniform1iv(this.addr,W),zJ(Z,W);for(let H=0;H!==K;++H)$.setTexture3D(Q[H]||bW,W[H])}function $N(J,Q,$){let Z=this.cache,K=Q.length,W=_6($,K);if(!BJ(Z,W))J.uniform1iv(this.addr,W),zJ(Z,W);let H;if(this.type===J.SAMPLER_CUBE_SHADOW)H=C6(fW);else H=xW;for(let Y=0;Y!==K;++Y)$.setTextureCube(Q[Y]||H,W[Y])}function ZN(J,Q,$){let Z=this.cache,K=Q.length,W=_6($,K);if(!BJ(Z,W))J.uniform1iv(this.addr,W),zJ(Z,W);for(let H=0;H!==K;++H)$.setTexture2DArray(Q[H]||hW,W[H])}function KN(J){switch(J){case 5126:return gG;case 35664:return pG;case 35665:return mG;case 35666:return lG;case 35674:return dG;case 35675:return uG;case 35676:return cG;case 5124:case 35670:return nG;case 35667:case 35671:return sG;case 35668:case 35672:return iG;case 35669:case 35673:return oG;case 5125:return aG;case 36294:return rG;case 36295:return tG;case 36296:return eG;case 35678:case 36198:case 36298:case 36306:case 35682:return JN;case 35679:case 36299:case 36307:return QN;case 35680:case 36300:case 36308:case 36293:return $N;case 36289:case 36303:case 36311:case 36292:return ZN}}class gW{constructor(J,Q,$){this.id=J,this.addr=$,this.cache=[],this.type=Q.type,this.setValue=xG(Q.type)}}class pW{constructor(J,Q,$){this.id=J,this.addr=$,this.cache=[],this.type=Q.type,this.size=Q.size,this.setValue=KN(Q.type)}}class mW{constructor(J){this.id=J,this.seq=[],this.map={}}setValue(J,Q,$){let Z=this.seq;for(let K=0,W=Z.length;K!==W;++K){let H=Z[K];H.setValue(J,Q[H.id],$)}}}var i$=/(\w+)(\])?(\[|\.)?/g;function RW(J,Q){J.seq.push(Q),J.map[Q.id]=Q}function WN(J,Q,$){let Z=J.name,K=Z.length;i$.lastIndex=0;while(!0){let W=i$.exec(Z),H=i$.lastIndex,Y=W[1],X=W[2]==="]",U=W[3];if(X)Y=Y|0;if(U===void 0||U==="["&&H+2===K){RW($,U===void 0?new gW(Y,J,Q):new pW(Y,J,Q));break}else{let E=$.map[Y];if(E===void 0)E=new mW(Y),RW($,E);$=E}}}class N7{constructor(J,Q){this.seq=[],this.map={};let $=J.getProgramParameter(Q,J.ACTIVE_UNIFORMS);for(let W=0;W<$;++W){let H=J.getActiveUniform(Q,W),Y=J.getUniformLocation(Q,H.name);WN(H,Y,this)}let Z=[],K=[];for(let W of this.seq)if(W.type===J.SAMPLER_2D_SHADOW||W.type===J.SAMPLER_CUBE_SHADOW||W.type===J.SAMPLER_2D_ARRAY_SHADOW)Z.push(W);else K.push(W);if(Z.length>0)this.seq=Z.concat(K)}setValue(J,Q,$,Z){let K=this.map[Q];if(K!==void 0)K.setValue(J,$,Z)}setOptional(J,Q,$){let Z=Q[$];if(Z!==void 0)this.setValue(J,$,Z)}static upload(J,Q,$,Z){for(let K=0,W=Q.length;K!==W;++K){let H=Q[K],Y=$[H.id];if(Y.needsUpdate!==!1)H.setValue(J,Y.value,Z)}}static seqWithValue(J,Q){let $=[];for(let Z=0,K=J.length;Z!==K;++Z){let W=J[Z];if(W.id in Q)$.push(W)}return $}}function MW(J,Q,$){let Z=J.createShader(Q);return J.shaderSource(Z,$),J.compileShader(Z),Z}var HN=37297,YN=0;function XN(J,Q){let $=J.split(`
`),Z=[],K=Math.max(Q-6,0),W=Math.min(Q+6,$.length);for(let H=K;H<W;H++){let Y=H+1;Z.push(`${Y===Q?">":" "} ${Y}: ${$[H]}`)}return Z.join(`
`)}var kW=new m0;function UN(J){e0._getMatrix(kW,e0.workingColorSpace,J);let Q=`mat3( ${kW.elements.map(($)=>$.toFixed(4))} )`;switch(e0.getTransfer(J)){case Z$:return[Q,"LinearTransferOETF"];case NJ:return[Q,"sRGBTransferOETF"];default:return T0("WebGLProgram: Unsupported color space: ",J),[Q,"LinearTransferOETF"]}}function LW(J,Q,$){let Z=J.getShaderParameter(Q,J.COMPILE_STATUS),W=(J.getShaderInfoLog(Q)||"").trim();if(Z&&W==="")return"";let H=/ERROR: 0:(\d+)/.exec(W);if(H){let Y=parseInt(H[1]);return $.toUpperCase()+`

`+W+`

`+XN(J.getShaderSource(Q),Y)}else return W}function GN(J,Q){let $=UN(Q);return[`vec4 ${J}( vec4 value ) {`,`	return ${$[1]}( vec4( ${$[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var NN={[NQ]:"Linear",[EQ]:"Reinhard",[qQ]:"Cineon",[FQ]:"ACESFilmic",[OQ]:"AgX",[RQ]:"Neutral",[DQ]:"Custom"};function EN(J,Q){let $=NN[Q];if($===void 0)return T0("WebGLProgram: Unsupported toneMapping:",Q),"vec3 "+J+"( vec3 color ) { return LinearToneMapping( color ); }";return"vec3 "+J+"( vec3 color ) { return "+$+"ToneMapping( color ); }"}var z6=new j;function qN(){e0.getLuminanceCoefficients(z6);let J=z6.x.toFixed(4),Q=z6.y.toFixed(4),$=z6.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${J}, ${Q}, ${$} );`,"\treturn dot( weights, rgb );","}"].join(`
`)}function FN(J){return[J.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",J.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(G7).join(`
`)}function DN(J){let Q=[];for(let $ in J){let Z=J[$];if(Z===!1)continue;Q.push("#define "+$+" "+Z)}return Q.join(`
`)}function ON(J,Q){let $={},Z=J.getProgramParameter(Q,J.ACTIVE_ATTRIBUTES);for(let K=0;K<Z;K++){let W=J.getActiveAttrib(Q,K),H=W.name,Y=1;if(W.type===J.FLOAT_MAT2)Y=2;if(W.type===J.FLOAT_MAT3)Y=3;if(W.type===J.FLOAT_MAT4)Y=4;$[H]={type:W.type,location:J.getAttribLocation(Q,H),locationSize:Y}}return $}function G7(J){return J!==""}function VW(J,Q){let $=Q.numSpotLightShadows+Q.numSpotLightMaps-Q.numSpotLightShadowsWithMaps;return J.replace(/NUM_SUN_LIGHTS/g,Q.numSunLights).replace(/NUM_DIR_LIGHTS/g,Q.numDirLights).replace(/NUM_SPOT_LIGHTS/g,Q.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,Q.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,$).replace(/NUM_RECT_AREA_LIGHTS/g,Q.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,Q.numPointLights).replace(/NUM_HEMI_LIGHTS/g,Q.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,Q.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,Q.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,Q.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,Q.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,Q.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,Q.numLightProbeGrids)}function BW(J,Q){return J.replace(/NUM_CLIPPING_PLANES/g,Q.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,Q.numClippingPlanes-Q.numClipIntersection)}var RN=/^[ \t]*#include +<([\w\d./]+)>/gm;function a$(J){return J.replace(RN,MN)}function MN(J,Q){let $=s0[Q];if($===void 0)throw Error("THREE.WebGLProgram: Can not resolve #include <"+Q+">");return a$($)}var kN=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function zW(J){return J.replace(kN,LN)}function LN(J,Q,$,Z){let K="";for(let W=parseInt(Q);W<parseInt($);W++)K+=Z.replace(/\[\s*i\s*\]/g,"[ "+W+" ]").replace(/UNROLLED_LOOP_INDEX/g,W);return K}function IW(J){let Q=`precision ${J.precision} float;
	precision ${J.precision} int;
	precision ${J.precision} sampler2D;
	precision ${J.precision} samplerCube;
	precision ${J.precision} sampler3D;
	precision ${J.precision} sampler2DArray;
	precision ${J.precision} sampler2DShadow;
	precision ${J.precision} samplerCubeShadow;
	precision ${J.precision} sampler2DArrayShadow;
	precision ${J.precision} isampler2D;
	precision ${J.precision} isampler3D;
	precision ${J.precision} isamplerCube;
	precision ${J.precision} isampler2DArray;
	precision ${J.precision} usampler2D;
	precision ${J.precision} usampler3D;
	precision ${J.precision} usamplerCube;
	precision ${J.precision} usampler2DArray;
	`;if(J.precision==="highp")Q+=`
#define HIGH_PRECISION`;else if(J.precision==="mediump")Q+=`
#define MEDIUM_PRECISION`;else if(J.precision==="lowp")Q+=`
#define LOW_PRECISION`;return Q}var VN={[o8]:"SHADOWMAP_TYPE_PCF",[C8]:"SHADOWMAP_TYPE_VSM"};function BN(J){return VN[J.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var zN={[T8]:"ENVMAP_MODE_REFRACTION"};function IN(J){if(J.envMap===!1)return"ENVMAP_MODE_REFLECTION";return zN[J.envMapMode]||"ENVMAP_MODE_REFLECTION"}var AN={[LK]:"ENVMAP_BLENDING_MULTIPLY",[VK]:"ENVMAP_BLENDING_MIX",[BK]:"ENVMAP_BLENDING_ADD"};function _N(J){if(J.envMap===!1)return"ENVMAP_BLENDING_NONE";return AN[J.combine]||"ENVMAP_BLENDING_NONE"}function CN(J,Q,$,Z){let K=J.getContext(),W=$.defines,H=$.vertexShader,Y=$.fragmentShader,X=BN($),U=$.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",N=IN($),E=_N($),G=FN($),D=DN(W),R=K.createProgram(),k,F,q=$.glslVersion?"#version "+$.glslVersion+`
`:"";if($.isRawShaderMaterial){if(k=["#define SHADER_TYPE "+$.shaderType,"#define SHADER_NAME "+$.shaderName,D].filter(G7).join(`
`),k.length>0)k+=`
`;if(F=["#define SHADER_TYPE "+$.shaderType,"#define SHADER_NAME "+$.shaderName,D].filter(G7).join(`
`),F.length>0)F+=`
`}else k=[IW($),"#define SHADER_TYPE "+$.shaderType,"#define SHADER_NAME "+$.shaderName,D,$.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",$.batching?"#define USE_BATCHING":"",$.batchingColor?"#define USE_BATCHING_COLOR":"",$.instancing?"#define USE_INSTANCING":"",$.instancingColor?"#define USE_INSTANCING_COLOR":"",$.instancingMorph?"#define USE_INSTANCING_MORPH":"",$.useFog&&$.fog?"#define USE_FOG":"",$.useFog&&$.fogExp2?"#define FOG_EXP2":"",$.map?"#define USE_MAP":"",$.envMap?"#define USE_ENVMAP":"",$.envMap?"#define "+N:"",$.lightMap?"#define USE_LIGHTMAP":"",$.aoMap?"#define USE_AOMAP":"",$.bumpMap?"#define USE_BUMPMAP":"",$.normalMap?"#define USE_NORMALMAP":"",$.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",$.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",$.displacementMap?"#define USE_DISPLACEMENTMAP":"",$.emissiveMap?"#define USE_EMISSIVEMAP":"",$.anisotropy?"#define USE_ANISOTROPY":"",$.anisotropyMap?"#define USE_ANISOTROPYMAP":"",$.clearcoatMap?"#define USE_CLEARCOATMAP":"",$.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",$.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",$.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",$.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",$.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",$.specularMap?"#define USE_SPECULARMAP":"",$.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",$.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",$.roughnessMap?"#define USE_ROUGHNESSMAP":"",$.metalnessMap?"#define USE_METALNESSMAP":"",$.alphaMap?"#define USE_ALPHAMAP":"",$.alphaHash?"#define USE_ALPHAHASH":"",$.transmission?"#define USE_TRANSMISSION":"",$.transmissionMap?"#define USE_TRANSMISSIONMAP":"",$.thicknessMap?"#define USE_THICKNESSMAP":"",$.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",$.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",$.mapUv?"#define MAP_UV "+$.mapUv:"",$.alphaMapUv?"#define ALPHAMAP_UV "+$.alphaMapUv:"",$.lightMapUv?"#define LIGHTMAP_UV "+$.lightMapUv:"",$.aoMapUv?"#define AOMAP_UV "+$.aoMapUv:"",$.emissiveMapUv?"#define EMISSIVEMAP_UV "+$.emissiveMapUv:"",$.bumpMapUv?"#define BUMPMAP_UV "+$.bumpMapUv:"",$.normalMapUv?"#define NORMALMAP_UV "+$.normalMapUv:"",$.displacementMapUv?"#define DISPLACEMENTMAP_UV "+$.displacementMapUv:"",$.metalnessMapUv?"#define METALNESSMAP_UV "+$.metalnessMapUv:"",$.roughnessMapUv?"#define ROUGHNESSMAP_UV "+$.roughnessMapUv:"",$.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+$.anisotropyMapUv:"",$.clearcoatMapUv?"#define CLEARCOATMAP_UV "+$.clearcoatMapUv:"",$.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+$.clearcoatNormalMapUv:"",$.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+$.clearcoatRoughnessMapUv:"",$.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+$.diffuseRoughnessMapUv:"",$.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+$.iridescenceMapUv:"",$.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+$.iridescenceThicknessMapUv:"",$.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+$.sheenColorMapUv:"",$.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+$.sheenRoughnessMapUv:"",$.specularMapUv?"#define SPECULARMAP_UV "+$.specularMapUv:"",$.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+$.specularColorMapUv:"",$.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+$.specularIntensityMapUv:"",$.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+$.transmissionMapUv:"",$.thicknessMapUv?"#define THICKNESSMAP_UV "+$.thicknessMapUv:"",$.vertexTangents&&$.flatShading===!1?"#define USE_TANGENT":"",$.vertexNormals?"#define HAS_NORMAL":"",$.vertexColors?"#define USE_COLOR":"",$.vertexAlphas?"#define USE_COLOR_ALPHA":"",$.vertexUv1s?"#define USE_UV1":"",$.vertexUv2s?"#define USE_UV2":"",$.vertexUv3s?"#define USE_UV3":"",$.pointsUvs?"#define USE_POINTS_UV":"",$.flatShading?"#define FLAT_SHADED":"",$.skinning?"#define USE_SKINNING":"",$.morphTargets?"#define USE_MORPHTARGETS":"",$.morphNormals&&$.flatShading===!1?"#define USE_MORPHNORMALS":"",$.morphColors?"#define USE_MORPHCOLORS":"",$.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+$.morphTextureStride:"",$.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+$.morphTargetsCount:"",$.doubleSided?"#define DOUBLE_SIDED":"",$.flipSided?"#define FLIP_SIDED":"",$.shadowMapEnabled?"#define USE_SHADOWMAP":"",$.shadowMapEnabled?"#define "+X:"",$.sizeAttenuation?"#define USE_SIZEATTENUATION":"",$.numLightProbes>0?"#define USE_LIGHT_PROBES":"",$.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",$.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","\tattribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","\tattribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","\tuniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","\tattribute vec2 uv1;","#endif","#ifdef USE_UV2","\tattribute vec2 uv2;","#endif","#ifdef USE_UV3","\tattribute vec2 uv3;","#endif","#ifdef USE_TANGENT","\tattribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","\tattribute vec4 color;","#elif defined( USE_COLOR )","\tattribute vec3 color;","#endif","#ifdef USE_SKINNING","\tattribute vec4 skinIndex;","\tattribute vec4 skinWeight;","#endif",`
`].filter(G7).join(`
`),F=[IW($),"#define SHADER_TYPE "+$.shaderType,"#define SHADER_NAME "+$.shaderName,D,$.useFog&&$.fog?"#define USE_FOG":"",$.useFog&&$.fogExp2?"#define FOG_EXP2":"",$.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",$.map?"#define USE_MAP":"",$.matcap?"#define USE_MATCAP":"",$.envMap?"#define USE_ENVMAP":"",$.envMap?"#define "+U:"",$.envMap?"#define "+N:"",$.envMap?"#define "+E:"",$.envMapPMREM?"#define ENVMAP_MAX_LOD "+$.envMapMaxLod+".0":"",$.envMapPMREM?"#define ENVMAP_SIZE "+$.envMapSize+".0":"",$.lightMap?"#define USE_LIGHTMAP":"",$.aoMap?"#define USE_AOMAP":"",$.bumpMap?"#define USE_BUMPMAP":"",$.normalMap?"#define USE_NORMALMAP":"",$.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",$.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",$.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",$.emissiveMap?"#define USE_EMISSIVEMAP":"",$.anisotropy?"#define USE_ANISOTROPY":"",$.anisotropyMap?"#define USE_ANISOTROPYMAP":"",$.clearcoat?"#define USE_CLEARCOAT":"",$.clearcoatMap?"#define USE_CLEARCOATMAP":"",$.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",$.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",$.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",$.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",$.dispersion?"#define USE_DISPERSION":"",$.retroreflection?"#define USE_RETROREFLECTION":"",$.iridescence?"#define USE_IRIDESCENCE":"",$.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",$.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",$.specularMap?"#define USE_SPECULARMAP":"",$.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",$.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",$.roughnessMap?"#define USE_ROUGHNESSMAP":"",$.metalnessMap?"#define USE_METALNESSMAP":"",$.alphaMap?"#define USE_ALPHAMAP":"",$.alphaTest?"#define USE_ALPHATEST":"",$.alphaHash?"#define USE_ALPHAHASH":"",$.sheen?"#define USE_SHEEN":"",$.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",$.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",$.transmission?"#define USE_TRANSMISSION":"",$.transmissionMap?"#define USE_TRANSMISSIONMAP":"",$.thicknessMap?"#define USE_THICKNESSMAP":"",$.vertexTangents&&$.flatShading===!1?"#define USE_TANGENT":"",$.vertexColors||$.instancingColor?"#define USE_COLOR":"",$.vertexAlphas||$.batchingColor?"#define USE_COLOR_ALPHA":"",$.vertexUv1s?"#define USE_UV1":"",$.vertexUv2s?"#define USE_UV2":"",$.vertexUv3s?"#define USE_UV3":"",$.pointsUvs?"#define USE_POINTS_UV":"",$.gradientMap?"#define USE_GRADIENTMAP":"",$.flatShading?"#define FLAT_SHADED":"",$.doubleSided?"#define DOUBLE_SIDED":"",$.flipSided?"#define FLIP_SIDED":"",$.shadowMapEnabled?"#define USE_SHADOWMAP":"",$.shadowMapEnabled?"#define "+X:"",$.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",$.numLightProbes>0?"#define USE_LIGHT_PROBES":"",$.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",$.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",$.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",$.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",$.toneMapping!==U9?"#define TONE_MAPPING":"",$.toneMapping!==U9?s0.tonemapping_pars_fragment:"",$.toneMapping!==U9?EN("toneMapping",$.toneMapping):"",$.dithering?"#define DITHERING":"",$.opaque?"#define OPAQUE":"",s0.colorspace_pars_fragment,GN("linearToOutputTexel",$.outputColorSpace),qN(),$.useDepthPacking?"#define DEPTH_PACKING "+$.depthPacking:"",`
`].filter(G7).join(`
`);if(H=a$(H),H=VW(H,$),H=BW(H,$),Y=a$(Y),Y=VW(Y,$),Y=BW(Y,$),H=zW(H),Y=zW(Y),$.isRawShaderMaterial!==!0)q=`#version 300 es
`,k=[G,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+k,F=["#define varying in",$.glslVersion===Y$?"":"layout(location = 0) out highp vec4 pc_fragColor;",$.glslVersion===Y$?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+F;let z=q+k+H,B=q+F+Y,V=MW(K,K.VERTEX_SHADER,z),_=MW(K,K.FRAGMENT_SHADER,B);if(K.attachShader(R,V),K.attachShader(R,_),$.index0AttributeName!==void 0)K.bindAttribLocation(R,0,$.index0AttributeName);else if($.hasPositionAttribute===!0)K.bindAttribLocation(R,0,"position");K.linkProgram(R);function C(f){if(J.debug.checkShaderErrors){let S=K.getProgramInfoLog(R)||"",p=K.getShaderInfoLog(V)||"",a=K.getShaderInfoLog(_)||"",w=S.trim(),c=p.trim(),n=a.trim(),x=!0,K0=!0;if(K.getProgramParameter(R,K.LINK_STATUS)===!1)if(x=!1,typeof J.debug.onShaderError==="function")J.debug.onShaderError(K,R,V,_);else{let d=LW(K,V,"vertex"),r=LW(K,_,"fragment");g0("WebGLProgram: Shader Error "+K.getError()+" - VALIDATE_STATUS "+K.getProgramParameter(R,K.VALIDATE_STATUS)+`

Material Name: `+f.name+`
Material Type: `+f.type+`

Program Info Log: `+w+`
`+d+`
`+r)}else if(w!=="")T0("WebGLProgram: Program Info Log:",w);else if(c===""||n==="")K0=!1;if(K0)f.diagnostics={runnable:x,programLog:w,vertexShader:{log:c,prefix:k},fragmentShader:{log:n,prefix:F}}}K.deleteShader(V),K.deleteShader(_),O=new N7(K,R),I=ON(K,R)}let O;this.getUniforms=function(){if(O===void 0)C(this);return O};let I;this.getAttributes=function(){if(I===void 0)C(this);return I};let P=$.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){if(P===!1)P=K.getProgramParameter(R,HN);return P},this.destroy=function(){Z.releaseStatesOfProgram(this),K.deleteProgram(R),this.program=void 0},this.type=$.shaderType,this.name=$.shaderName,this.id=YN++,this.cacheKey=Q,this.usedTimes=1,this.program=R,this.vertexShader=V,this.fragmentShader=_,this}var PN=0;class lW{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(J,Q,$){let Z=this._getShaderCacheForMaterial(J);if(Z.has(Q)===!1)Z.add(Q),Q.usedTimes++;if(Z.has($)===!1)Z.add($),$.usedTimes++;return this}remove(J){let Q=this.materialCache.get(J);for(let $ of Q)if($.usedTimes--,$.usedTimes===0)this.shaderCache.delete($.code);return this.materialCache.delete(J),this}getVertexShaderStage(J){return this._getShaderStage(J.vertexShader)}getFragmentShaderStage(J){return this._getShaderStage(J.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(J){let Q=this.materialCache,$=Q.get(J);if($===void 0)$=new Set,Q.set(J,$);return $}_getShaderStage(J){let Q=this.shaderCache,$=Q.get(J);if($===void 0)$=new dW(J),Q.set(J,$);return $}}class dW{constructor(J){this.id=PN++,this.code=J,this.usedTimes=0}}function wN(J){return J===$8||J===e7||J===J6}function TN(J,Q,$,Z,K,W){let H=new Z6,Y=new lW,X=new Set,U=[],N=new Map,E=Z.logarithmicDepthBuffer,G={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function D(O){if(X.add(O),O===0)return"uv";return`uv${O}`}function R(O,I,P,f,S,p){let a=f.fog,w=S.geometry,c=O.isMeshStandardMaterial||O.isMeshLambertMaterial||O.isMeshPhongMaterial?f.environment:null,n=O.isMeshStandardMaterial||O.isMeshLambertMaterial&&!O.envMap||O.isMeshPhongMaterial&&!O.envMap,x=Q.get(O.envMap||c,n),K0=G[O.type],d=Z.precision;if(O.precision!==null){if(d=Z.getMaxPrecision(O.precision),d!==O.precision)T0("WebGLProgram.getParameters:",O.precision,"not supported, using",d,"instead.")}let r=w.morphAttributes.position||w.morphAttributes.normal||w.morphAttributes.color,Q0=r!==void 0?r.length:0,B0=0;if(w.morphAttributes.position!==void 0)B0=1;if(w.morphAttributes.normal!==void 0)B0=2;if(w.morphAttributes.color!==void 0)B0=3;let i,$0,I0,y0;if(K0){let M0=E9[K0];i=M0.vertexShader,$0=M0.fragmentShader}else{i=O.vertexShader,$0=O.fragmentShader;let M0=Y.getVertexShaderStage(O),UJ=Y.getFragmentShaderStage(O);Y.update(O,M0,UJ),I0=M0.id,y0=UJ.id}let v0=J.getRenderTarget(),L0=J.state.buffers.depth.getReversed(),$J=S.isInstancedMesh===!0,c0=S.isBatchedMesh===!0,x0=!!O.map,QJ=!!O.matcap,t=!!x,W0=t&&x.isPMREMTexture===!0,U0=!!O.aoMap,z0=!!O.lightMap,V0=!!O.bumpMap&&O.wireframe===!1,h0=!!O.normalMap,S0=!!O.displacementMap,i0=!!O.emissiveMap,a0=!!O.metalnessMap,KJ=!!O.roughnessMap,v=O.anisotropy>0,LJ=O.clearcoat>0,d0=O.diffuseRoughness>0,OJ=O.dispersion>0,D0=O.retroreflectivity>0,YJ=O.iridescence>0,b0=O.sheen>0,p0=O.transmission>0,VJ=v&&!!O.anisotropyMap,A=LJ&&!!O.clearcoatMap,M=LJ&&!!O.clearcoatNormalMap,h=LJ&&!!O.clearcoatRoughnessMap,J0=d0&&!!O.diffuseRoughnessMap,e=YJ&&!!O.iridescenceMap,X0=YJ&&!!O.iridescenceThicknessMap,E0=b0&&!!O.sheenColorMap,l=b0&&!!O.sheenRoughnessMap,o=!!O.specularMap,G0=!!O.specularColorMap,T=!!O.specularIntensityMap,s=p0&&!!O.transmissionMap,u=p0&&!!O.thicknessMap,Z0=!!O.gradientMap,H0=!!O.alphaMap,F0=O.alphaTest>0,j0=!!O.alphaHash,w0=!!O.extensions,R0=U9;if(O.toneMapped){if(v0===null||v0.isXRRenderTarget===!0)R0=J.toneMapping}let f0=W0?x.isCompressedCubeTexture?x.image[0].mipmaps:x.mipmaps:null,u0={shaderID:K0,shaderType:O.type,shaderName:O.name,vertexShader:i,fragmentShader:$0,defines:O.defines,customVertexShaderID:I0,customFragmentShaderID:y0,isRawShaderMaterial:O.isRawShaderMaterial===!0,glslVersion:O.glslVersion,precision:d,batching:c0,batchingColor:c0&&S._colorsTexture!==null,instancing:$J,instancingColor:$J&&S.instanceColor!==null,instancingMorph:$J&&S.morphTexture!==null,outputColorSpace:v0===null?J.outputColorSpace:v0.isXRRenderTarget===!0?v0.texture.colorSpace:e0.workingColorSpace,alphaToCoverage:!!O.alphaToCoverage,map:x0,matcap:QJ,envMap:t,envMapMode:t&&x.mapping,envMapPMREM:W0,envMapMaxLod:W0?f0.length-1:null,envMapSize:W0?f0[0].width:null,aoMap:U0,lightMap:z0,bumpMap:V0,normalMap:h0,displacementMap:S0,emissiveMap:i0,normalMapObjectSpace:h0&&O.normalMapType===jK,normalMapTangentSpace:h0&&O.normalMapType===Q$,packedNormalMap:h0&&O.normalMapType===Q$&&wN(O.normalMap.format),metalnessMap:a0,roughnessMap:KJ,anisotropy:v,anisotropyMap:VJ,clearcoat:LJ,clearcoatMap:A,clearcoatNormalMap:M,clearcoatRoughnessMap:h,diffuseRoughness:d0,diffuseRoughnessMap:J0,dispersion:OJ,retroreflection:D0,iridescence:YJ,iridescenceMap:e,iridescenceThicknessMap:X0,sheen:b0,sheenColorMap:E0,sheenRoughnessMap:l,specularMap:o,specularColorMap:G0,specularIntensityMap:T,transmission:p0,transmissionMap:s,thicknessMap:u,gradientMap:Z0,opaque:O.transparent===!1&&O.blending===a8&&O.alphaToCoverage===!1,alphaMap:H0,alphaTest:F0,alphaHash:j0,combine:O.combine,mapUv:x0&&D(O.map.channel),aoMapUv:U0&&D(O.aoMap.channel),lightMapUv:z0&&D(O.lightMap.channel),bumpMapUv:V0&&D(O.bumpMap.channel),normalMapUv:h0&&D(O.normalMap.channel),displacementMapUv:S0&&D(O.displacementMap.channel),emissiveMapUv:i0&&D(O.emissiveMap.channel),metalnessMapUv:a0&&D(O.metalnessMap.channel),roughnessMapUv:KJ&&D(O.roughnessMap.channel),anisotropyMapUv:VJ&&D(O.anisotropyMap.channel),clearcoatMapUv:A&&D(O.clearcoatMap.channel),clearcoatNormalMapUv:M&&D(O.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:h&&D(O.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:J0&&D(O.diffuseRoughnessMap.channel),iridescenceMapUv:e&&D(O.iridescenceMap.channel),iridescenceThicknessMapUv:X0&&D(O.iridescenceThicknessMap.channel),sheenColorMapUv:E0&&D(O.sheenColorMap.channel),sheenRoughnessMapUv:l&&D(O.sheenRoughnessMap.channel),specularMapUv:o&&D(O.specularMap.channel),specularColorMapUv:G0&&D(O.specularColorMap.channel),specularIntensityMapUv:T&&D(O.specularIntensityMap.channel),transmissionMapUv:s&&D(O.transmissionMap.channel),thicknessMapUv:u&&D(O.thicknessMap.channel),alphaMapUv:H0&&D(O.alphaMap.channel),vertexTangents:!!w.attributes.tangent&&(h0||v),vertexNormals:!!w.attributes.normal,vertexColors:O.vertexColors,vertexAlphas:O.vertexColors===!0&&!!w.attributes.color&&w.attributes.color.itemSize===4,pointsUvs:S.isPoints===!0&&!!w.attributes.uv&&(x0||H0),fog:!!a,useFog:O.fog===!0,fogExp2:!!a&&a.isFogExp2,flatShading:O.wireframe===!1&&(O.flatShading===!0||w.attributes.normal===void 0&&h0===!1&&(O.isMeshLambertMaterial||O.isMeshPhongMaterial||O.isMeshStandardMaterial||O.isMeshPhysicalMaterial)),sizeAttenuation:O.sizeAttenuation===!0,logarithmicDepthBuffer:E,reversedDepthBuffer:L0,skinning:S.isSkinnedMesh===!0,hasPositionAttribute:w.attributes.position!==void 0,morphTargets:w.morphAttributes.position!==void 0,morphNormals:w.morphAttributes.normal!==void 0,morphColors:w.morphAttributes.color!==void 0,morphTargetsCount:Q0,morphTextureStride:B0,numSunLights:I.sun.length,numDirLights:I.directional.length,numPointLights:I.point.length,numSpotLights:I.spot.length,numSpotLightMaps:I.spotLightMap.length,numRectAreaLights:I.rectArea.length,numHemiLights:I.hemi.length,numSunLightShadows:I.sunShadowMap.length,numDirLightShadows:I.directionalShadowMap.length,numPointLightShadows:I.pointShadowMap.length,numSpotLightShadows:I.spotShadowMap.length,numSpotLightShadowsWithMaps:I.numSpotLightShadowsWithMaps,numLightProbes:I.numLightProbes,numLightProbeGrids:p.filter((M0)=>M0.texture!==null).length,numClippingPlanes:W.numPlanes,numClipIntersection:W.numIntersection,dithering:O.dithering,shadowMapEnabled:J.shadowMap.enabled&&P.length>0,shadowMapType:J.shadowMap.type,toneMapping:R0,decodeVideoTexture:x0&&O.map.isVideoTexture===!0&&e0.getTransfer(O.map.colorSpace)===NJ,decodeVideoTextureEmissive:i0&&O.emissiveMap.isVideoTexture===!0&&e0.getTransfer(O.emissiveMap.colorSpace)===NJ,premultipliedAlpha:O.premultipliedAlpha,doubleSided:O.side===uJ,flipSided:O.side===pJ,useDepthPacking:O.depthPacking>=0,depthPacking:O.depthPacking||0,index0AttributeName:O.index0AttributeName,extensionClipCullDistance:w0&&O.extensions.clipCullDistance===!0&&$.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(w0&&O.extensions.multiDraw===!0||c0)&&$.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:$.has("KHR_parallel_shader_compile"),customProgramCacheKey:O.customProgramCacheKey()};return u0.vertexUv1s=X.has(1),u0.vertexUv2s=X.has(2),u0.vertexUv3s=X.has(3),X.clear(),u0}function k(O){let I=[];if(O.shaderID)I.push(O.shaderID);else I.push(O.customVertexShaderID),I.push(O.customFragmentShaderID);if(O.defines!==void 0)for(let P in O.defines)I.push(P),I.push(O.defines[P]);if(O.isRawShaderMaterial===!1)F(I,O),q(I,O),I.push(J.outputColorSpace);return I.push(O.customProgramCacheKey),I.join()}function F(O,I){O.push(I.precision),O.push(I.outputColorSpace),O.push(I.envMapMode),O.push(I.envMapPMREM),O.push(I.envMapMaxLod),O.push(I.envMapSize),O.push(I.mapUv),O.push(I.alphaMapUv),O.push(I.lightMapUv),O.push(I.aoMapUv),O.push(I.bumpMapUv),O.push(I.normalMapUv),O.push(I.displacementMapUv),O.push(I.emissiveMapUv),O.push(I.metalnessMapUv),O.push(I.roughnessMapUv),O.push(I.anisotropyMapUv),O.push(I.clearcoatMapUv),O.push(I.clearcoatNormalMapUv),O.push(I.clearcoatRoughnessMapUv),O.push(I.diffuseRoughnessMapUv),O.push(I.iridescenceMapUv),O.push(I.iridescenceThicknessMapUv),O.push(I.sheenColorMapUv),O.push(I.sheenRoughnessMapUv),O.push(I.specularMapUv),O.push(I.specularColorMapUv),O.push(I.specularIntensityMapUv),O.push(I.transmissionMapUv),O.push(I.thicknessMapUv),O.push(I.combine),O.push(I.fogExp2),O.push(I.sizeAttenuation),O.push(I.morphTargetsCount),O.push(I.numSunLights),O.push(I.numDirLights),O.push(I.numPointLights),O.push(I.numSpotLights),O.push(I.numSpotLightMaps),O.push(I.numHemiLights),O.push(I.numRectAreaLights),O.push(I.numSunLightShadows),O.push(I.numDirLightShadows),O.push(I.numPointLightShadows),O.push(I.numSpotLightShadows),O.push(I.numSpotLightShadowsWithMaps),O.push(I.numLightProbes),O.push(I.numLightProbeGrids),O.push(I.shadowMapType),O.push(I.toneMapping),O.push(I.numClippingPlanes),O.push(I.numClipIntersection),O.push(I.depthPacking)}function q(O,I){if(H.disableAll(),I.instancing)H.enable(0);if(I.instancingColor)H.enable(1);if(I.instancingMorph)H.enable(2);if(I.matcap)H.enable(3);if(I.envMap)H.enable(4);if(I.normalMapObjectSpace)H.enable(5);if(I.normalMapTangentSpace)H.enable(6);if(I.clearcoat)H.enable(7);if(I.iridescence)H.enable(8);if(I.alphaTest)H.enable(9);if(I.vertexColors)H.enable(10);if(I.vertexAlphas)H.enable(11);if(I.vertexUv1s)H.enable(12);if(I.vertexUv2s)H.enable(13);if(I.vertexUv3s)H.enable(14);if(I.vertexTangents)H.enable(15);if(I.anisotropy)H.enable(16);if(I.alphaHash)H.enable(17);if(I.batching)H.enable(18);if(I.dispersion)H.enable(19);if(I.retroreflection)H.enable(24);if(I.diffuseRoughness)H.enable(25);if(I.batchingColor)H.enable(20);if(I.gradientMap)H.enable(21);if(I.packedNormalMap)H.enable(22);if(I.vertexNormals)H.enable(23);if(O.push(H.mask),H.disableAll(),I.fog)H.enable(0);if(I.useFog)H.enable(1);if(I.flatShading)H.enable(2);if(I.logarithmicDepthBuffer)H.enable(3);if(I.reversedDepthBuffer)H.enable(4);if(I.skinning)H.enable(5);if(I.morphTargets)H.enable(6);if(I.morphNormals)H.enable(7);if(I.morphColors)H.enable(8);if(I.premultipliedAlpha)H.enable(9);if(I.shadowMapEnabled)H.enable(10);if(I.doubleSided)H.enable(11);if(I.flipSided)H.enable(12);if(I.useDepthPacking)H.enable(13);if(I.dithering)H.enable(14);if(I.transmission)H.enable(15);if(I.sheen)H.enable(16);if(I.opaque)H.enable(17);if(I.pointsUvs)H.enable(18);if(I.decodeVideoTexture)H.enable(19);if(I.decodeVideoTextureEmissive)H.enable(20);if(I.alphaToCoverage)H.enable(21);if(I.numLightProbeGrids>0)H.enable(22);if(I.hasPositionAttribute)H.enable(23);O.push(H.mask)}function z(O){let I=G[O.type],P;if(I){let f=E9[I];P=rK.clone(f.uniforms)}else P=O.uniforms;return P}function B(O,I){let P=N.get(I);if(P!==void 0)++P.usedTimes;else P=new CN(J,I,O,K),U.push(P),N.set(I,P);return P}function V(O){if(--O.usedTimes===0){let I=U.indexOf(O);U[I]=U[U.length-1],U.pop(),N.delete(O.cacheKey),O.destroy()}}function _(O){Y.remove(O)}function C(){Y.dispose()}return{getParameters:R,getProgramCacheKey:k,getUniforms:z,acquireProgram:B,releaseProgram:V,releaseShaderCache:_,programs:U,dispose:C}}function SN(){let J=new WeakMap;function Q(H){return J.has(H)}function $(H){let Y=J.get(H);if(Y===void 0)Y={},J.set(H,Y);return Y}function Z(H){J.delete(H)}function K(H,Y,X){J.get(H)[Y]=X}function W(){J=new WeakMap}return{has:Q,get:$,remove:Z,update:K,dispose:W}}function jN(J,Q){if(J.groupOrder!==Q.groupOrder)return J.groupOrder-Q.groupOrder;else if(J.renderOrder!==Q.renderOrder)return J.renderOrder-Q.renderOrder;else if(J.material.id!==Q.material.id)return J.material.id-Q.material.id;else if(J.materialVariant!==Q.materialVariant)return J.materialVariant-Q.materialVariant;else if(J.z!==Q.z)return J.z-Q.z;else return J.id-Q.id}function AW(J,Q){if(J.groupOrder!==Q.groupOrder)return J.groupOrder-Q.groupOrder;else if(J.renderOrder!==Q.renderOrder)return J.renderOrder-Q.renderOrder;else if(J.z!==Q.z)return Q.z-J.z;else return J.id-Q.id}function _W(){let J=[],Q=0,$=[],Z=[],K=[];function W(){Q=0,$.length=0,Z.length=0,K.length=0}function H(G){let D=0;if(G.isInstancedMesh)D+=2;if(G.isSkinnedMesh)D+=1;return D}function Y(G,D,R,k,F,q){let z=J[Q];if(z===void 0)z={id:G.id,object:G,geometry:D,material:R,materialVariant:H(G),groupOrder:k,renderOrder:G.renderOrder,z:F,group:q},J[Q]=z;else z.id=G.id,z.object=G,z.geometry=D,z.material=R,z.materialVariant=H(G),z.groupOrder=k,z.renderOrder=G.renderOrder,z.z=F,z.group=q;return Q++,z}function X(G,D,R,k,F,q,z){if(z.reversedDepth===!0)F=-F;let B=Y(G,D,R,k,F,q);if(R.transmission>0)Z.push(B);else if(R.transparent===!0)K.push(B);else $.push(B)}function U(G,D,R,k,F,q){let z=Y(G,D,R,k,F,q);if(R.transmission>0)Z.unshift(z);else if(R.transparent===!0)K.unshift(z);else $.unshift(z)}function N(G,D){if($.length>1)$.sort(G||jN);if(Z.length>1)Z.sort(D||AW);if(K.length>1)K.sort(D||AW)}function E(){for(let G=Q,D=J.length;G<D;G++){let R=J[G];if(R.id===null)break;R.id=null,R.object=null,R.geometry=null,R.material=null,R.group=null}}return{opaque:$,transmissive:Z,transparent:K,init:W,push:X,unshift:U,finish:E,sort:N}}function yN(){let J=new WeakMap;function Q(Z,K){let W=J.get(Z),H;if(W===void 0)H=new _W,J.set(Z,[H]);else if(K>=W.length)H=new _W,W.push(H);else H=W[K];return H}function $(){J=new WeakMap}return{get:Q,dispose:$}}function vN(){let J={};return{get:function(Q){if(J[Q.id]!==void 0)return J[Q.id];let $;switch(Q.type){case"SunLight":case"DirectionalLight":$={direction:new j,color:new o0};break;case"SpotLight":$={position:new j,direction:new j,color:new o0,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":$={position:new j,color:new o0,distance:0,decay:0};break;case"HemisphereLight":$={direction:new j,skyColor:new o0,groundColor:new o0};break;case"RectAreaLight":$={color:new o0,position:new j,halfWidth:new j,halfHeight:new j};break}return J[Q.id]=$,$}}}function fN(){let J={};return{get:function(Q){if(J[Q.id]!==void 0)return J[Q.id];let $;switch(Q.type){case"SunLight":case"DirectionalLight":$={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Y0};break;case"SpotLight":$={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Y0};break;case"PointLight":$={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Y0,shadowCameraNear:1,shadowCameraFar:1000};break}return J[Q.id]=$,$}}}var hN=0;function bN(J,Q){return(Q.castShadow?2:0)-(J.castShadow?2:0)+(Q.map?1:0)-(J.map?1:0)}function xN(J){let Q=new vN,$=fN(),Z={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let U=0;U<9;U++)Z.probe.push(new j);let K=new j,W=new JJ,H=new JJ;function Y(U){let N=0,E=0,G=0;for(let p=0;p<9;p++)Z.probe[p].set(0,0,0);let D=0,R=0,k=0,F=0,q=0,z=0,B=0,V=0,_=0,C=0,O=0,I=0,P=0,f=0;U.sort(bN);for(let p=0,a=U.length;p<a;p++){let w=U[p],c=w.color,n=w.intensity,x=w.distance,K0=null;if(w.shadow&&w.shadow.map)if(w.shadow.map.texture.format===$8)K0=w.shadow.map.texture;else K0=w.shadow.map.depthTexture||w.shadow.map.texture;if(w.isAmbientLight)N+=c.r*n,E+=c.g*n,G+=c.b*n;else if(w.isLightProbe){for(let d=0;d<9;d++)Z.probe[d].addScaledVector(w.sh.coefficients[d],n);f++}else if(w.isSunLight){let d=Q.get(w);if(d.color.copy(w.color).multiplyScalar(w.intensity),w.castShadow){let r=w.shadow,Q0=$.get(w);Q0.shadowIntensity=r.intensity,Q0.shadowBias=r.bias,Q0.shadowNormalBias=r.normalBias,Q0.shadowRadius=r.radius,Q0.shadowMapSize.copy(r.mapSize).multiply(r.getFrameExtents()),Z.sunShadow[R]=Q0,Z.sunShadowMap[R]=K0;let B0=r.getViewportCount();for(let i=0;i<B0;i++)Z.sunShadowMatrix[k+i]=r.getMatrix(i),Z.sunShadowCascade[k+i]=r._cascadeData[i];k+=B0,R++}Z.sun[D]=d,D++}else if(w.isDirectionalLight){let d=Q.get(w);if(d.color.copy(w.color).multiplyScalar(w.intensity),w.castShadow){let r=w.shadow,Q0=$.get(w);Q0.shadowIntensity=r.intensity,Q0.shadowBias=r.bias,Q0.shadowNormalBias=r.normalBias,Q0.shadowRadius=r.radius,Q0.shadowMapSize=r.mapSize,Z.directionalShadow[F]=Q0,Z.directionalShadowMap[F]=K0,Z.directionalShadowMatrix[F]=w.shadow.matrix,_++}Z.directional[F]=d,F++}else if(w.isSpotLight){let d=Q.get(w);d.position.setFromMatrixPosition(w.matrixWorld),d.color.copy(c).multiplyScalar(n),d.distance=x,d.coneCos=Math.cos(w.angle),d.penumbraCos=Math.cos(w.angle*(1-w.penumbra)),d.decay=w.decay,Z.spot[z]=d;let r=w.shadow;if(w.map){if(Z.spotLightMap[I]=w.map,I++,r.updateMatrices(w),w.castShadow)P++}if(Z.spotLightMatrix[z]=r.matrix,w.castShadow){let Q0=$.get(w);Q0.shadowIntensity=r.intensity,Q0.shadowBias=r.bias,Q0.shadowNormalBias=r.normalBias,Q0.shadowRadius=r.radius,Q0.shadowMapSize=r.mapSize,Z.spotShadow[z]=Q0,Z.spotShadowMap[z]=K0,O++}z++}else if(w.isRectAreaLight){let d=Q.get(w);d.color.copy(c).multiplyScalar(n),d.halfWidth.set(w.width*0.5,0,0),d.halfHeight.set(0,w.height*0.5,0),Z.rectArea[B]=d,B++}else if(w.isPointLight){let d=Q.get(w);if(d.color.copy(w.color).multiplyScalar(w.intensity),d.distance=w.distance,d.decay=w.decay,w.castShadow){let r=w.shadow,Q0=$.get(w);Q0.shadowIntensity=r.intensity,Q0.shadowBias=r.bias,Q0.shadowNormalBias=r.normalBias,Q0.shadowRadius=r.radius,Q0.shadowMapSize=r.mapSize,Q0.shadowCameraNear=r.camera.near,Q0.shadowCameraFar=r.camera.far,Z.pointShadow[q]=Q0,Z.pointShadowMap[q]=K0,Z.pointShadowMatrix[q]=w.shadow.matrix,C++}Z.point[q]=d,q++}else if(w.isHemisphereLight){let d=Q.get(w);d.skyColor.copy(w.color).multiplyScalar(n),d.groundColor.copy(w.groundColor).multiplyScalar(n),Z.hemi[V]=d,V++}}if(B>0)if(J.has("OES_texture_float_linear")===!0)Z.rectAreaLTC1=O0.LTC_FLOAT_1,Z.rectAreaLTC2=O0.LTC_FLOAT_2;else Z.rectAreaLTC1=O0.LTC_HALF_1,Z.rectAreaLTC2=O0.LTC_HALF_2;Z.ambient[0]=N,Z.ambient[1]=E,Z.ambient[2]=G;let S=Z.hash;if(S.sunLength!==D||S.directionalLength!==F||S.pointLength!==q||S.spotLength!==z||S.rectAreaLength!==B||S.hemiLength!==V||S.numSunShadows!==R||S.numDirectionalShadows!==_||S.numPointShadows!==C||S.numSpotShadows!==O||S.numSpotMaps!==I||S.numLightProbes!==f)Z.sun.length=D,Z.directional.length=F,Z.spot.length=z,Z.rectArea.length=B,Z.point.length=q,Z.hemi.length=V,Z.sunShadow.length=R,Z.sunShadowMap.length=R,Z.sunShadowMatrix.length=k,Z.sunShadowCascade.length=k,Z.directionalShadow.length=_,Z.directionalShadowMap.length=_,Z.directionalShadowMatrix.length=_,Z.pointShadow.length=C,Z.pointShadowMap.length=C,Z.pointShadowMatrix.length=C,Z.spotShadow.length=O,Z.spotShadowMap.length=O,Z.spotLightMatrix.length=O+I-P,Z.spotLightMap.length=I,Z.numSpotLightShadowsWithMaps=P,Z.numLightProbes=f,S.sunLength=D,S.directionalLength=F,S.pointLength=q,S.spotLength=z,S.rectAreaLength=B,S.hemiLength=V,S.numSunShadows=R,S.numDirectionalShadows=_,S.numPointShadows=C,S.numSpotShadows=O,S.numSpotMaps=I,S.numLightProbes=f,Z.version=hN++}function X(U,N){let E=0,G=0,D=0,R=0,k=0,F=0,q=N.matrixWorldInverse;for(let z=0,B=U.length;z<B;z++){let V=U[z];if(V.isSunLight){let _=Z.sun[E];_.direction.setFromMatrixPosition(V.matrixWorld),_.direction.transformDirection(q),E++}else if(V.isDirectionalLight){let _=Z.directional[G];_.direction.setFromMatrixPosition(V.matrixWorld),K.setFromMatrixPosition(V.target.matrixWorld),_.direction.sub(K),_.direction.transformDirection(q),G++}else if(V.isSpotLight){let _=Z.spot[R];_.position.setFromMatrixPosition(V.matrixWorld),_.position.applyMatrix4(q),_.direction.setFromMatrixPosition(V.matrixWorld),K.setFromMatrixPosition(V.target.matrixWorld),_.direction.sub(K),_.direction.transformDirection(q),R++}else if(V.isRectAreaLight){let _=Z.rectArea[k];_.position.setFromMatrixPosition(V.matrixWorld),_.position.applyMatrix4(q),H.identity(),W.copy(V.matrixWorld),W.premultiply(q),H.extractRotation(W),_.halfWidth.set(V.width*0.5,0,0),_.halfHeight.set(0,V.height*0.5,0),_.halfWidth.applyMatrix4(H),_.halfHeight.applyMatrix4(H),k++}else if(V.isPointLight){let _=Z.point[D];_.position.setFromMatrixPosition(V.matrixWorld),_.position.applyMatrix4(q),D++}else if(V.isHemisphereLight){let _=Z.hemi[F];_.direction.setFromMatrixPosition(V.matrixWorld),_.direction.transformDirection(q),F++}}}return{setup:Y,setupView:X,state:Z}}function CW(J){let Q=new xN(J),$=[],Z=[],K=[];function W(E){N.camera=E,$.length=0,Z.length=0,K.length=0}function H(E){if(E.isLightProbeGrid)K.push(E);else $.push(E)}function Y(E){Z.push(E)}function X(){Q.setup($),K.sort((E,G)=>E.priority-G.priority||E.id-G.id)}function U(E){Q.setupView($,E)}let N={lightsArray:$,shadowsArray:Z,lightProbeGridArray:K,camera:null,lights:Q,transmissionRenderTarget:{},textureUnits:0};return{init:W,state:N,setupLights:X,setupLightsView:U,pushLight:H,pushShadow:Y}}function gN(J){let Q=new WeakMap;function $(K,W=0){let H=Q.get(K),Y;if(H===void 0)Y=new CW(J),Q.set(K,[Y]);else if(W>=H.length)Y=new CW(J),H.push(Y);else Y=H[W];return Y}function Z(){Q=new WeakMap}return{get:$,dispose:Z}}var pN=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,mN=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,lN=[new j(1,0,0),new j(-1,0,0),new j(0,1,0),new j(0,-1,0),new j(0,0,1),new j(0,0,-1)],dN=[new j(0,-1,0),new j(0,-1,0),new j(0,0,1),new j(0,0,-1),new j(0,-1,0),new j(0,-1,0)],PW=new JJ,U7=new j,o$=new j;function uN(J,Q,$){let Z=new t9,K=new Y0,W=new Y0,H=new DJ,Y=new Y7,X=new w$,U={},N=$.maxTextureSize,E={[P8]:pJ,[pJ]:P8,[uJ]:uJ},G=new A9({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Y0},radius:{value:4}},vertexShader:pN,fragmentShader:mN}),D=G.clone();D.defines.HORIZONTAL_PASS=1;let R=new vJ;R.setAttribute("position",new X9(new Float32Array([-1,-1,0.5,3,-1,0.5,-1,3,0.5]),3));let k=new xJ(R,G),F=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=o8;let q=this.type;this.render=function(C,O,I){if(F.enabled===!1)return;if(F.autoUpdate===!1&&F.needsUpdate===!1)return;if(C.length===0)return;if(this.type===nZ)T0("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=o8;let P=J.getRenderTarget(),f=J.getActiveCubeFace(),S=J.getActiveMipmapLevel(),p=J.state;if(p.setBlending(J8),p.buffers.depth.getReversed()===!0)p.buffers.color.setClear(0,0,0,0);else p.buffers.color.setClear(1,1,1,1);p.buffers.depth.setTest(!0),p.setScissorTest(!1);let a=q!==this.type;if(a)O.traverse(function(w){if(w.material)if(Array.isArray(w.material))w.material.forEach((c)=>c.needsUpdate=!0);else w.material.needsUpdate=!0});for(let w=0,c=C.length;w<c;w++){let n=C[w],x=n.shadow;if(x===void 0){T0("WebGLShadowMap:",n,"has no shadow.");continue}if(x.autoUpdate===!1&&x.needsUpdate===!1)continue;K.copy(x.mapSize);let K0=x.getFrameExtents();if(K.multiply(K0),W.copy(x.mapSize),K.x>N||K.y>N){if(K.x>N)W.x=Math.floor(N/K0.x),K.x=W.x*K0.x,x.mapSize.x=W.x;if(K.y>N)W.y=Math.floor(N/K0.y),K.y=W.y*K0.y,x.mapSize.y=W.y}let d=J.state.buffers.depth.getReversed();if(x.camera._reversedDepth=d,x.map===null||a===!0){if(x.map!==null){if(x.map.depthTexture!==null)x.map.depthTexture.dispose(),x.map.depthTexture=null;x.map.dispose()}if(this.type===C8){if(n.isPointLight){T0("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}x.map=new oJ(K.x,K.y,{format:$8,type:G9,minFilter:iJ,magFilter:iJ,generateMipmaps:!1}),x.map.texture.name=n.name+".shadowMap",x.map.depthTexture=new x9(K.x,K.y,B9),x.map.depthTexture.name=n.name+".shadowMapDepth",x.map.depthTexture.format=S8,x.map.depthTexture.compareFunction=null,x.map.depthTexture.minFilter=j9,x.map.depthTexture.magFilter=j9}else{if(n.isPointLight)x.map=new A6(K.x),x.map.depthTexture=new N6(K.x,v9);else x.map=new oJ(K.x,K.y),x.map.depthTexture=new x9(K.x,K.y,v9);if(x.map.depthTexture.name=n.name+".shadowMap",x.map.depthTexture.format=S8,this.type===o8)x.map.depthTexture.compareFunction=d?W$:K$,x.map.depthTexture.minFilter=iJ,x.map.depthTexture.magFilter=iJ;else x.map.depthTexture.compareFunction=null,x.map.depthTexture.minFilter=j9,x.map.depthTexture.magFilter=j9}x.camera.updateProjectionMatrix()}if(x.map.isWebGLCubeRenderTarget!==!0&&(x.map.width!==K.x||x.map.height!==K.y))x.map.setSize(K.x,K.y);let r=x.map.isWebGLCubeRenderTarget?6:x.getViewportCount();if(n.isPointLight!==!0)x.updateMatrices(n,I);let Q0=(x.camera.layers.mask&4294967294)!==0?x.camera.layers:I.layers;for(let B0=0;B0<r;B0++){let i=x.getCamera(B0);if(n.isPointLight){let{camera:$0,matrix:I0}=x,y0=n.distance||$0.far;if(y0!==$0.far)$0.far=y0,$0.updateProjectionMatrix();U7.setFromMatrixPosition(n.matrixWorld),$0.position.copy(U7),o$.copy($0.position),o$.add(lN[B0]),$0.up.copy(dN[B0]),$0.lookAt(o$),$0.updateMatrixWorld(),I0.makeTranslation(-U7.x,-U7.y,-U7.z),PW.multiplyMatrices($0.projectionMatrix,$0.matrixWorldInverse),x._frustum.setFromProjectionMatrix(PW,$0.coordinateSystem,$0.reversedDepth)}if(x.map.isWebGLCubeRenderTarget)J.setRenderTarget(x.map,B0),J.clear();else{if(B0===0)J.setRenderTarget(x.map),J.clear();let $0=x.getViewport(B0);H.set(W.x*$0.x,W.y*$0.y,W.x*$0.z,W.y*$0.w),p.viewport(H)}Z=x.getFrustum(B0),V(O,I,i,n,Q0,this.type)}if(x.isPointLightShadow!==!0&&this.type===C8)z(x,I);x.needsUpdate=!1}q=this.type,F.needsUpdate=!1,J.setRenderTarget(P,f,S)};function z(C,O){let I=Q.update(k);if(G.defines.VSM_SAMPLES!==C.blurSamples)G.defines.VSM_SAMPLES=C.blurSamples,D.defines.VSM_SAMPLES=C.blurSamples,G.needsUpdate=!0,D.needsUpdate=!0;if(C.mapPass===null)C.mapPass=new oJ(K.x,K.y,{format:$8,type:G9});else if(C.mapPass.width!==C.map.width||C.mapPass.height!==C.map.height)C.mapPass.setSize(C.map.width,C.map.height);G.uniforms.shadow_pass.value=C.map.depthTexture,G.uniforms.resolution.value.set(C.map.width,C.map.height),G.uniforms.radius.value=C.radius,J.setRenderTarget(C.mapPass),J.clear(),J.renderBufferDirect(O,null,I,G,k,null),D.uniforms.shadow_pass.value=C.mapPass.texture,D.uniforms.resolution.value.set(C.map.width,C.map.height),D.uniforms.radius.value=C.radius,J.setRenderTarget(C.map),J.clear(),J.renderBufferDirect(O,null,I,D,k,null)}function B(C,O,I,P){let f=null,S=I.isPointLight===!0?C.customDistanceMaterial:C.customDepthMaterial;if(S!==void 0)f=S;else if(f=I.isPointLight===!0?X:Y,J.localClippingEnabled&&O.clipShadows===!0&&Array.isArray(O.clippingPlanes)&&O.clippingPlanes.length!==0||O.displacementMap&&O.displacementScale!==0||O.alphaMap&&O.alphaTest>0||O.map&&O.alphaTest>0||O.alphaToCoverage===!0){let p=f.uuid,a=O.uuid,w=U[p];if(w===void 0)w={},U[p]=w;let c=w[a];if(c===void 0)c=f.clone(),w[a]=c,O.addEventListener("dispose",_);f=c}if(f.visible=O.visible,f.wireframe=O.wireframe,P===C8)f.side=O.shadowSide!==null?O.shadowSide:O.side;else f.side=O.shadowSide!==null?O.shadowSide:E[O.side];if(f.alphaMap=O.alphaMap,f.alphaTest=O.alphaToCoverage===!0?0.5:O.alphaTest,f.map=O.map,f.clipShadows=O.clipShadows,f.clippingPlanes=O.clippingPlanes,f.clipIntersection=O.clipIntersection,f.displacementMap=O.displacementMap,f.displacementScale=O.displacementScale,f.displacementBias=O.displacementBias,f.wireframeLinewidth=O.wireframeLinewidth,f.linewidth=O.linewidth,I.isPointLight===!0&&f.isMeshDistanceMaterial===!0){let p=J.properties.get(f);p.light=I}return f}function V(C,O,I,P,f,S){if(C.visible===!1)return;if(C.layers.test(f)&&(C.isMesh||C.isLine||C.isPoints)){if((C.castShadow||C.receiveShadow&&S===C8)&&(!C.frustumCulled||C.intersectsFrustum(Z))){C.modelViewMatrix.multiplyMatrices(I.matrixWorldInverse,C.matrixWorld);let w=Q.update(C),c=C.material;if(Array.isArray(c)){let n=w.groups;for(let x=0,K0=n.length;x<K0;x++){let d=n[x],r=c[d.materialIndex];if(r&&r.visible){let Q0=B(C,r,P,S);C.onBeforeShadow(J,C,O,I,w,Q0,d),J.renderBufferDirect(I,null,w,Q0,C,d),C.onAfterShadow(J,C,O,I,w,Q0,d)}}}else if(c.visible){let n=B(C,c,P,S);C.onBeforeShadow(J,C,O,I,w,n,null),J.renderBufferDirect(I,null,w,n,C,null),C.onAfterShadow(J,C,O,I,w,n,null)}}}let a=C.children;for(let w=0,c=a.length;w<c;w++)V(a[w],O,I,P,f,S)}function _(C){C.target.removeEventListener("dispose",_);for(let I in U){let P=U[I],f=C.target.uuid;if(f in P)P[f].dispose(),delete P[f]}}}function cN(J,Q){function $(){let T=!1,s=new DJ,u=null,Z0=new DJ(0,0,0,0);return{setMask:function(H0){if(u!==H0&&!T)J.colorMask(H0,H0,H0,H0),u=H0},setLocked:function(H0){T=H0},setClear:function(H0,F0,j0,w0,R0){if(R0===!0)H0*=w0,F0*=w0,j0*=w0;if(s.set(H0,F0,j0,w0),Z0.equals(s)===!1)J.clearColor(H0,F0,j0,w0),Z0.copy(s)},reset:function(){T=!1,u=null,Z0.set(-1,0,0,0)}}}function Z(){let T=!1,s=!1,u=null,Z0=null,H0=null;return{setReversed:function(F0){if(s!==F0){let j0=Q.get("EXT_clip_control");if(F0)j0.clipControlEXT(j0.LOWER_LEFT_EXT,j0.ZERO_TO_ONE_EXT);else j0.clipControlEXT(j0.LOWER_LEFT_EXT,j0.NEGATIVE_ONE_TO_ONE_EXT);s=F0;let w0=H0;H0=null,this.setClear(w0)}},getReversed:function(){return s},setTest:function(F0){if(F0)L0(J.DEPTH_TEST);else $J(J.DEPTH_TEST)},setMask:function(F0){if(u!==F0&&!T)J.depthMask(F0),u=F0},setFunc:function(F0){if(s)F0=mK[F0];if(Z0!==F0){switch(F0){case qK:J.depthFunc(J.NEVER);break;case FK:J.depthFunc(J.ALWAYS);break;case DK:J.depthFunc(J.LESS);break;case GQ:J.depthFunc(J.LEQUAL);break;case OK:J.depthFunc(J.EQUAL);break;case RK:J.depthFunc(J.GEQUAL);break;case MK:J.depthFunc(J.GREATER);break;case kK:J.depthFunc(J.NOTEQUAL);break;default:J.depthFunc(J.LEQUAL)}Z0=F0}},setLocked:function(F0){T=F0},setClear:function(F0){if(H0!==F0){if(H0=F0,s)F0=1-F0;J.clearDepth(F0)}},reset:function(){T=!1,u=null,Z0=null,H0=null,s=!1}}}function K(){let T=!1,s=null,u=null,Z0=null,H0=null,F0=null,j0=null,w0=null,R0=null;return{setTest:function(f0){if(!T)if(f0)L0(J.STENCIL_TEST);else $J(J.STENCIL_TEST)},setMask:function(f0){if(s!==f0&&!T)J.stencilMask(f0),s=f0},setFunc:function(f0,u0,M0){if(u!==f0||Z0!==u0||H0!==M0)J.stencilFunc(f0,u0,M0),u=f0,Z0=u0,H0=M0},setOp:function(f0,u0,M0){if(F0!==f0||j0!==u0||w0!==M0)J.stencilOp(f0,u0,M0),F0=f0,j0=u0,w0=M0},setLocked:function(f0){T=f0},setClear:function(f0){if(R0!==f0)J.clearStencil(f0),R0=f0},reset:function(){T=!1,s=null,u=null,Z0=null,H0=null,F0=null,j0=null,w0=null,R0=null}}}let W=new $,H=new Z,Y=new K,X={},U=new WeakMap,N={},E={},G={},D=new WeakMap,R=[],k=null,F=!1,q=null,z=null,B=null,V=null,_=null,C=null,O=null,I=new o0(0,0,0),P=0,f=!1,S=null,p=null,a=null,w=null,c=null,n=J.getParameter(J.MAX_COMBINED_TEXTURE_IMAGE_UNITS),x=!1,K0=0,d=J.getParameter(J.VERSION);if(d.indexOf("WebGL")!==-1)K0=parseFloat(/^WebGL (\d)/.exec(d)[1]),x=K0>=1;else if(d.indexOf("OpenGL ES")!==-1)K0=parseFloat(/^OpenGL ES (\d)/.exec(d)[1]),x=K0>=2;let r=null,Q0={},B0=J.getParameter(J.SCISSOR_BOX),i=J.getParameter(J.VIEWPORT),$0=new DJ().fromArray(B0),I0=new DJ().fromArray(i);function y0(T,s,u,Z0){let H0=new Uint8Array(4),F0=J.createTexture();J.bindTexture(T,F0),J.texParameteri(T,J.TEXTURE_MIN_FILTER,J.NEAREST),J.texParameteri(T,J.TEXTURE_MAG_FILTER,J.NEAREST);for(let j0=0;j0<u;j0++)if(T===J.TEXTURE_3D||T===J.TEXTURE_2D_ARRAY)J.texImage3D(s,0,J.RGBA,1,1,Z0,0,J.RGBA,J.UNSIGNED_BYTE,H0);else J.texImage2D(s+j0,0,J.RGBA,1,1,0,J.RGBA,J.UNSIGNED_BYTE,H0);return F0}let v0={};v0[J.TEXTURE_2D]=y0(J.TEXTURE_2D,J.TEXTURE_2D,1),v0[J.TEXTURE_CUBE_MAP]=y0(J.TEXTURE_CUBE_MAP,J.TEXTURE_CUBE_MAP_POSITIVE_X,6),v0[J.TEXTURE_2D_ARRAY]=y0(J.TEXTURE_2D_ARRAY,J.TEXTURE_2D_ARRAY,1,1),v0[J.TEXTURE_3D]=y0(J.TEXTURE_3D,J.TEXTURE_3D,1,1),W.setClear(0,0,0,1),H.setClear(1),Y.setClear(0),L0(J.DEPTH_TEST),H.setFunc(GQ),V0(!1),h0(HQ),L0(J.CULL_FACE),U0(J8);function L0(T){if(N[T]!==!0)J.enable(T),N[T]=!0}function $J(T){if(N[T]!==!1)J.disable(T),N[T]=!1}function c0(T,s){if(G[T]!==s){if(J.bindFramebuffer(T,s),G[T]=s,T===J.DRAW_FRAMEBUFFER)G[J.FRAMEBUFFER]=s;if(T===J.FRAMEBUFFER)G[J.DRAW_FRAMEBUFFER]=s;return!0}return!1}function x0(T,s){let u=R,Z0=!1;if(T){if(u=D.get(s),u===void 0)u=[],D.set(s,u);let H0=T.textures;if(u.length!==H0.length||u[0]!==J.COLOR_ATTACHMENT0){for(let F0=0,j0=H0.length;F0<j0;F0++)u[F0]=J.COLOR_ATTACHMENT0+F0;u.length=H0.length,Z0=!0}}else if(u[0]!==J.BACK)u[0]=J.BACK,Z0=!0;if(Z0)J.drawBuffers(u)}function QJ(T){if(k!==T)return J.useProgram(T),k=T,!0;return!1}let t={[w8]:J.FUNC_ADD,[iZ]:J.FUNC_SUBTRACT,[oZ]:J.FUNC_REVERSE_SUBTRACT};t[aZ]=J.MIN,t[rZ]=J.MAX;let W0={[tZ]:J.ZERO,[eZ]:J.ONE,[JK]:J.SRC_COLOR,[$K]:J.SRC_ALPHA,[XK]:J.SRC_ALPHA_SATURATE,[HK]:J.DST_COLOR,[KK]:J.DST_ALPHA,[QK]:J.ONE_MINUS_SRC_COLOR,[ZK]:J.ONE_MINUS_SRC_ALPHA,[YK]:J.ONE_MINUS_DST_COLOR,[WK]:J.ONE_MINUS_DST_ALPHA,[UK]:J.CONSTANT_COLOR,[GK]:J.ONE_MINUS_CONSTANT_COLOR,[NK]:J.CONSTANT_ALPHA,[EK]:J.ONE_MINUS_CONSTANT_ALPHA};function U0(T,s,u,Z0,H0,F0,j0,w0,R0,f0){if(T===J8){if(F===!0)$J(J.BLEND),F=!1;return}if(F===!1)L0(J.BLEND),F=!0;if(T!==sZ){if(T!==q||f0!==f){if(z!==w8||_!==w8)J.blendEquation(J.FUNC_ADD),z=w8,_=w8;if(f0)switch(T){case a8:J.blendFuncSeparate(J.ONE,J.ONE_MINUS_SRC_ALPHA,J.ONE,J.ONE_MINUS_SRC_ALPHA);break;case YQ:J.blendFunc(J.ONE,J.ONE);break;case XQ:J.blendFuncSeparate(J.ZERO,J.ONE_MINUS_SRC_COLOR,J.ZERO,J.ONE);break;case UQ:J.blendFuncSeparate(J.DST_COLOR,J.ONE_MINUS_SRC_ALPHA,J.ZERO,J.ONE);break;default:g0("WebGLState: Invalid blending: ",T);break}else switch(T){case a8:J.blendFuncSeparate(J.SRC_ALPHA,J.ONE_MINUS_SRC_ALPHA,J.ONE,J.ONE_MINUS_SRC_ALPHA);break;case YQ:J.blendFuncSeparate(J.SRC_ALPHA,J.ONE,J.ONE,J.ONE);break;case XQ:g0("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case UQ:g0("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:g0("WebGLState: Invalid blending: ",T);break}B=null,V=null,C=null,O=null,I.set(0,0,0),P=0,q=T,f=f0}return}if(H0=H0||s,F0=F0||u,j0=j0||Z0,s!==z||H0!==_)J.blendEquationSeparate(t[s],t[H0]),z=s,_=H0;if(u!==B||Z0!==V||F0!==C||j0!==O)J.blendFuncSeparate(W0[u],W0[Z0],W0[F0],W0[j0]),B=u,V=Z0,C=F0,O=j0;if(w0.equals(I)===!1||R0!==P)J.blendColor(w0.r,w0.g,w0.b,R0),I.copy(w0),P=R0;q=T,f=!1}function z0(T,s){T.side===uJ?$J(J.CULL_FACE):L0(J.CULL_FACE);let u=T.side===pJ;if(s)u=!u;V0(u),T.blending===a8&&T.transparent===!1?U0(J8):U0(T.blending,T.blendEquation,T.blendSrc,T.blendDst,T.blendEquationAlpha,T.blendSrcAlpha,T.blendDstAlpha,T.blendColor,T.blendAlpha,T.premultipliedAlpha),H.setFunc(T.depthFunc),H.setTest(T.depthTest),H.setMask(T.depthWrite),W.setMask(T.colorWrite);let Z0=T.stencilWrite;if(Y.setTest(Z0),Z0)Y.setMask(T.stencilWriteMask),Y.setFunc(T.stencilFunc,T.stencilRef,T.stencilFuncMask),Y.setOp(T.stencilFail,T.stencilZFail,T.stencilZPass);i0(T.polygonOffset,T.polygonOffsetFactor,T.polygonOffsetUnits),T.alphaToCoverage===!0?L0(J.SAMPLE_ALPHA_TO_COVERAGE):$J(J.SAMPLE_ALPHA_TO_COVERAGE)}function V0(T){if(S!==T){if(T)J.frontFace(J.CW);else J.frontFace(J.CCW);S=T}}function h0(T){if(T!==uZ){if(L0(J.CULL_FACE),T!==p)if(T===HQ)J.cullFace(J.BACK);else if(T===cZ)J.cullFace(J.FRONT);else J.cullFace(J.FRONT_AND_BACK)}else $J(J.CULL_FACE);p=T}function S0(T){if(T!==a){if(x)J.lineWidth(T);a=T}}function i0(T,s,u){if(T){if(L0(J.POLYGON_OFFSET_FILL),w!==s||c!==u){if(w=s,c=u,H.getReversed())s=-s,u=-u;J.polygonOffset(s,u)}}else $J(J.POLYGON_OFFSET_FILL)}function a0(T){if(T)L0(J.SCISSOR_TEST);else $J(J.SCISSOR_TEST)}function KJ(T){if(T===void 0)T=J.TEXTURE0+n-1;if(r!==T)J.activeTexture(T),r=T}function v(T,s,u){if(u===void 0)if(r===null)u=J.TEXTURE0+n-1;else u=r;let Z0=Q0[u];if(Z0===void 0)Z0={type:void 0,texture:void 0},Q0[u]=Z0;if(Z0.type!==T||Z0.texture!==s){if(r!==u)J.activeTexture(u),r=u;J.bindTexture(T,s||v0[T]),Z0.type=T,Z0.texture=s}}function LJ(){let T=Q0[r];if(T!==void 0&&T.type!==void 0)J.bindTexture(T.type,null),T.type=void 0,T.texture=void 0}function d0(){try{J.compressedTexImage2D(...arguments)}catch(T){g0("WebGLState:",T)}}function OJ(){try{J.compressedTexImage3D(...arguments)}catch(T){g0("WebGLState:",T)}}function D0(){try{J.texSubImage2D(...arguments)}catch(T){g0("WebGLState:",T)}}function YJ(){try{J.texSubImage3D(...arguments)}catch(T){g0("WebGLState:",T)}}function b0(){try{J.compressedTexSubImage2D(...arguments)}catch(T){g0("WebGLState:",T)}}function p0(){try{J.compressedTexSubImage3D(...arguments)}catch(T){g0("WebGLState:",T)}}function VJ(){try{J.texStorage2D(...arguments)}catch(T){g0("WebGLState:",T)}}function A(){try{J.texStorage3D(...arguments)}catch(T){g0("WebGLState:",T)}}function M(){try{J.texImage2D(...arguments)}catch(T){g0("WebGLState:",T)}}function h(){try{J.texImage3D(...arguments)}catch(T){g0("WebGLState:",T)}}function J0(T){if(E[T]!==void 0)return E[T];else return J.getParameter(T)}function e(T,s){if(E[T]!==s)J.pixelStorei(T,s),E[T]=s}function X0(T){if($0.equals(T)===!1)J.scissor(T.x,T.y,T.z,T.w),$0.copy(T)}function E0(T){if(I0.equals(T)===!1)J.viewport(T.x,T.y,T.z,T.w),I0.copy(T)}function l(T,s){let u=U.get(s);if(u===void 0)u=new WeakMap,U.set(s,u);let Z0=u.get(T);if(Z0===void 0)Z0=J.getUniformBlockIndex(s,T.name),J.uniformBlockBinding(s,Z0,Z0),u.set(T,Z0)}function o(T,s,u){let H0=U.get(s).get(T);if(X[H0]!==u)J.bindBufferBase(J.UNIFORM_BUFFER,H0,u),X[H0]=u}function G0(){J.disable(J.BLEND),J.disable(J.CULL_FACE),J.disable(J.DEPTH_TEST),J.disable(J.POLYGON_OFFSET_FILL),J.disable(J.SCISSOR_TEST),J.disable(J.STENCIL_TEST),J.disable(J.SAMPLE_ALPHA_TO_COVERAGE),J.blendEquation(J.FUNC_ADD),J.blendFunc(J.ONE,J.ZERO),J.blendFuncSeparate(J.ONE,J.ZERO,J.ONE,J.ZERO),J.blendColor(0,0,0,0),J.colorMask(!0,!0,!0,!0),J.clearColor(0,0,0,0),J.depthMask(!0),J.depthFunc(J.LESS),H.setReversed(!1),J.clearDepth(1),J.stencilMask(4294967295),J.stencilFunc(J.ALWAYS,0,4294967295),J.stencilOp(J.KEEP,J.KEEP,J.KEEP),J.clearStencil(0),J.cullFace(J.BACK),J.frontFace(J.CCW),J.polygonOffset(0,0),J.activeTexture(J.TEXTURE0),J.bindFramebuffer(J.FRAMEBUFFER,null),J.bindFramebuffer(J.DRAW_FRAMEBUFFER,null),J.bindFramebuffer(J.READ_FRAMEBUFFER,null),J.useProgram(null),J.lineWidth(1),J.scissor(0,0,J.canvas.width,J.canvas.height),J.viewport(0,0,J.canvas.width,J.canvas.height),J.pixelStorei(J.PACK_ALIGNMENT,4),J.pixelStorei(J.UNPACK_ALIGNMENT,4),J.pixelStorei(J.UNPACK_FLIP_Y_WEBGL,!1),J.pixelStorei(J.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),J.pixelStorei(J.UNPACK_COLORSPACE_CONVERSION_WEBGL,J.BROWSER_DEFAULT_WEBGL),J.pixelStorei(J.PACK_ROW_LENGTH,0),J.pixelStorei(J.PACK_SKIP_PIXELS,0),J.pixelStorei(J.PACK_SKIP_ROWS,0),J.pixelStorei(J.UNPACK_ROW_LENGTH,0),J.pixelStorei(J.UNPACK_IMAGE_HEIGHT,0),J.pixelStorei(J.UNPACK_SKIP_PIXELS,0),J.pixelStorei(J.UNPACK_SKIP_ROWS,0),J.pixelStorei(J.UNPACK_SKIP_IMAGES,0),N={},E={},r=null,Q0={},G={},X={},D=new WeakMap,R=[],k=null,F=!1,q=null,z=null,B=null,V=null,_=null,C=null,O=null,I=new o0(0,0,0),P=0,f=!1,S=null,p=null,a=null,w=null,c=null,$0.set(0,0,J.canvas.width,J.canvas.height),I0.set(0,0,J.canvas.width,J.canvas.height),W.reset(),H.reset(),Y.reset()}return{buffers:{color:W,depth:H,stencil:Y},enable:L0,disable:$J,bindFramebuffer:c0,drawBuffers:x0,useProgram:QJ,setBlending:U0,setMaterial:z0,setFlipSided:V0,setCullFace:h0,setLineWidth:S0,setPolygonOffset:i0,setScissorTest:a0,activeTexture:KJ,bindTexture:v,unbindTexture:LJ,compressedTexImage2D:d0,compressedTexImage3D:OJ,texImage2D:M,texImage3D:h,pixelStorei:e,getParameter:J0,updateUBOMapping:l,uniformBlockBinding:o,texStorage2D:VJ,texStorage3D:A,texSubImage2D:D0,texSubImage3D:YJ,compressedTexSubImage2D:b0,compressedTexSubImage3D:p0,scissor:X0,viewport:E0,reset:G0}}function nN(J,Q,$,Z,K,W,H){let Y=Q.has("WEBGL_multisampled_render_to_texture")?Q.get("WEBGL_multisampled_render_to_texture"):null,X=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),U=new Y0,N=new WeakMap,E=new Set,G,D=new WeakMap,R=new Set,k=new FinalizationRegistry((A)=>R.delete(A)),F=!1;try{F=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch(A){}function q(A,M){return F?new OffscreenCanvas(A,M):c8("canvas")}function z(A,M,h){let J0=1,e=VJ(A);if(e.width>h||e.height>h)J0=h/Math.max(e.width,e.height);if(J0<1)if(typeof HTMLImageElement<"u"&&A instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&A instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&A instanceof ImageBitmap||typeof VideoFrame<"u"&&A instanceof VideoFrame){let X0=Math.floor(J0*e.width),E0=Math.floor(J0*e.height);if(G===void 0)G=q(X0,E0);let l=M?q(X0,E0):G;return l.width=X0,l.height=E0,l.getContext("2d").drawImage(A,0,0,X0,E0),T0("WebGLRenderer: Texture has been resized from ("+e.width+"x"+e.height+") to ("+X0+"x"+E0+")."),l}else{if("data"in A)T0("WebGLRenderer: Image in DataTexture is too big ("+e.width+"x"+e.height+").");return A}return A}function B(A){return A.generateMipmaps}function V(A){J.generateMipmap(A)}function _(A){if(A.isWebGLCubeRenderTarget)return J.TEXTURE_CUBE_MAP;if(A.isWebGL3DRenderTarget)return J.TEXTURE_3D;if(A.isWebGLArrayRenderTarget||A.isCompressedArrayTexture)return J.TEXTURE_2D_ARRAY;return J.TEXTURE_2D}function C(A,M,h,J0,e,X0=!1){if(A!==null){if(J[A]!==void 0)return J[A];T0("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+A+"'")}let E0;if(J0){if(E0=Q.get("EXT_texture_norm16"),!E0)T0("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension")}let l=M;if(M===J.RED){if(h===J.FLOAT)l=J.R32F;if(h===J.HALF_FLOAT)l=J.R16F;if(h===J.UNSIGNED_BYTE)l=J.R8;if(h===J.UNSIGNED_SHORT&&E0)l=E0.R16_EXT;if(h===J.SHORT&&E0)l=E0.R16_SNORM_EXT}if(M===J.RED_INTEGER){if(h===J.UNSIGNED_BYTE)l=J.R8UI;if(h===J.UNSIGNED_SHORT)l=J.R16UI;if(h===J.UNSIGNED_INT)l=J.R32UI;if(h===J.BYTE)l=J.R8I;if(h===J.SHORT)l=J.R16I;if(h===J.INT)l=J.R32I}if(M===J.RG){if(h===J.FLOAT)l=J.RG32F;if(h===J.HALF_FLOAT)l=J.RG16F;if(h===J.UNSIGNED_BYTE)l=J.RG8;if(h===J.UNSIGNED_SHORT&&E0)l=E0.RG16_EXT;if(h===J.SHORT&&E0)l=E0.RG16_SNORM_EXT}if(M===J.RG_INTEGER){if(h===J.UNSIGNED_BYTE)l=J.RG8UI;if(h===J.UNSIGNED_SHORT)l=J.RG16UI;if(h===J.UNSIGNED_INT)l=J.RG32UI;if(h===J.BYTE)l=J.RG8I;if(h===J.SHORT)l=J.RG16I;if(h===J.INT)l=J.RG32I}if(M===J.RGB_INTEGER){if(h===J.UNSIGNED_BYTE)l=J.RGB8UI;if(h===J.UNSIGNED_SHORT)l=J.RGB16UI;if(h===J.UNSIGNED_INT)l=J.RGB32UI;if(h===J.BYTE)l=J.RGB8I;if(h===J.SHORT)l=J.RGB16I;if(h===J.INT)l=J.RGB32I}if(M===J.RGBA_INTEGER){if(h===J.UNSIGNED_BYTE)l=J.RGBA8UI;if(h===J.UNSIGNED_SHORT)l=J.RGBA16UI;if(h===J.UNSIGNED_INT)l=J.RGBA32UI;if(h===J.BYTE)l=J.RGBA8I;if(h===J.SHORT)l=J.RGBA16I;if(h===J.INT)l=J.RGBA32I}if(M===J.RGB){if(h===J.UNSIGNED_SHORT&&E0)l=E0.RGB16_EXT;if(h===J.SHORT&&E0)l=E0.RGB16_SNORM_EXT;if(h===J.UNSIGNED_INT_5_9_9_9_REV)l=J.RGB9_E5;if(h===J.UNSIGNED_INT_10F_11F_11F_REV)l=J.R11F_G11F_B10F}if(M===J.RGBA){let o=X0?Z$:e0.getTransfer(e);if(h===J.FLOAT)l=J.RGBA32F;if(h===J.HALF_FLOAT)l=J.RGBA16F;if(h===J.UNSIGNED_BYTE)l=o===NJ?J.SRGB8_ALPHA8:J.RGBA8;if(h===J.UNSIGNED_SHORT&&E0)l=E0.RGBA16_EXT;if(h===J.SHORT&&E0)l=E0.RGBA16_SNORM_EXT;if(h===J.UNSIGNED_SHORT_4_4_4_4)l=J.RGBA4;if(h===J.UNSIGNED_SHORT_5_5_5_1)l=J.RGB5_A1}if(l===J.R16F||l===J.R32F||l===J.RG16F||l===J.RG32F||l===J.RGBA16F||l===J.RGBA32F)Q.get("EXT_color_buffer_float");return l}function O(A,M){let h;if(A){if(M===null||M===v9||M===Q8)h=J.DEPTH24_STENCIL8;else if(M===B9)h=J.DEPTH32F_STENCIL8;else if(M===e8)h=J.DEPTH24_STENCIL8,T0("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")}else if(M===null||M===v9||M===Q8)h=J.DEPTH_COMPONENT24;else if(M===B9)h=J.DEPTH_COMPONENT32F;else if(M===e8)h=J.DEPTH_COMPONENT16;return h}function I(A,M){if(B(A)===!0||A.isFramebufferTexture&&A.minFilter!==j9&&A.minFilter!==iJ)return Math.log2(Math.max(M.width,M.height))+1;else if(A.mipmaps.length>0)return A.mipmaps.length;else if(A.isCompressedTexture&&Array.isArray(A.image))return M.mipmaps.length;else return 1}function P(A){let M=new WeakRef(A);Z.get(A).__ref=M,R.add(M),k.register(A,M,M)}function f(A){let M=Z.get(A).__ref;if(M===void 0)return;R.delete(M),k.unregister(M)}function S(A){a(A.target)}function p(A){w(A.target)}function a(A){if(A.removeEventListener("dispose",S),f(A),n(A),A.isVideoTexture)N.delete(A);if(A.isHTMLTexture)E.delete(A)}function w(A){A.removeEventListener("dispose",p),f(A),K0(A)}function c(){for(let A of R){let M=A.deref();if(M===void 0)continue;if(M.isRenderTarget===!0)w(M);else a(M)}R.clear(),E.clear()}function n(A){let M=Z.get(A);if(M.__webglInit===void 0)return;let h=A.source,J0=D.get(h);if(J0){let e=J0[M.__cacheKey];if(e.usedTimes--,e.usedTimes===0)x(A);if(Object.keys(J0).length===0)D.delete(h)}Z.remove(A)}function x(A){let M=Z.get(A);J.deleteTexture(M.__webglTexture);let h=A.source,J0=D.get(h);delete J0[M.__cacheKey],H.memory.textures--}function K0(A){let M=Z.get(A);if(M.__depthDisposeCallback)M.__depthDisposeCallback();let h=A.depthTexture;if(h&&h.renderTarget===A)a(h);if(A.isWebGLCubeRenderTarget)for(let e=0;e<6;e++){if(Array.isArray(M.__webglFramebuffer[e]))for(let X0=0;X0<M.__webglFramebuffer[e].length;X0++)J.deleteFramebuffer(M.__webglFramebuffer[e][X0]);else J.deleteFramebuffer(M.__webglFramebuffer[e]);if(M.__webglDepthbuffer)J.deleteRenderbuffer(M.__webglDepthbuffer[e])}else{if(Array.isArray(M.__webglFramebuffer))for(let e=0;e<M.__webglFramebuffer.length;e++)J.deleteFramebuffer(M.__webglFramebuffer[e]);else J.deleteFramebuffer(M.__webglFramebuffer);if(M.__webglDepthbuffer)J.deleteRenderbuffer(M.__webglDepthbuffer);if(M.__webglMultisampledFramebuffer)J.deleteFramebuffer(M.__webglMultisampledFramebuffer);if(M.__webglColorRenderbuffer){for(let e=0;e<M.__webglColorRenderbuffer.length;e++)if(M.__webglColorRenderbuffer[e])J.deleteRenderbuffer(M.__webglColorRenderbuffer[e])}if(M.__webglDepthRenderbuffer)J.deleteRenderbuffer(M.__webglDepthRenderbuffer)}let J0=A.textures;for(let e=0,X0=J0.length;e<X0;e++){let E0=Z.get(J0[e]);if(E0.__webglTexture)J.deleteTexture(E0.__webglTexture),H.memory.textures--;Z.remove(J0[e])}Z.remove(A)}let d=0;function r(){d=0}function Q0(){return d}function B0(A){d=A}function i(){let A=d;if(A>=K.maxTextures)T0("WebGLTextures: Trying to use "+(A+1)+" texture units while this GPU supports only "+K.maxTextures);return d+=1,A}function $0(A){let M=[];return M.push(A.wrapS),M.push(A.wrapT),M.push(A.wrapR||0),M.push(A.magFilter),M.push(A.minFilter),M.push(A.anisotropy),M.push(A.internalFormat),M.push(A.format),M.push(A.type),M.push(A.generateMipmaps),M.push(A.mipmapsAutoUpdate),M.push(A.premultiplyAlpha),M.push(A.flipY),M.push(A.unpackAlignment),M.push(A.colorSpace),M.join()}function I0(A,M){let h=Z.get(A);if(A.isVideoTexture)b0(A);if(A.isRenderTargetTexture===!1&&A.isExternalTexture!==!0&&A.version>0&&h.__version!==A.version){let J0=A.image;if(J0===null)T0("WebGLRenderer: Texture marked for update but no image data found.");else if(J0.complete===!1)T0("WebGLRenderer: Texture marked for update but image is incomplete");else{z0(h,A,M);return}}else if(A.isExternalTexture)h.__webglTexture=A.sourceTexture?A.sourceTexture:null;$.bindTexture(J.TEXTURE_2D,h.__webglTexture,J.TEXTURE0+M)}function y0(A,M){let h=Z.get(A);if(A.isRenderTargetTexture===!1&&A.version>0&&h.__version!==A.version){z0(h,A,M);return}else if(A.isExternalTexture)h.__webglTexture=A.sourceTexture?A.sourceTexture:null;$.bindTexture(J.TEXTURE_2D_ARRAY,h.__webglTexture,J.TEXTURE0+M)}function v0(A,M){let h=Z.get(A);if(A.isRenderTargetTexture===!1&&A.version>0&&h.__version!==A.version){z0(h,A,M);return}$.bindTexture(J.TEXTURE_3D,h.__webglTexture,J.TEXTURE0+M)}function L0(A,M){let h=Z.get(A);if(A.version>0&&h.__version!==A.version){V0(h,A,M);return}$.bindTexture(J.TEXTURE_CUBE_MAP,h.__webglTexture,J.TEXTURE0+M)}let $J={[n7]:J.REPEAT,[s7]:J.CLAMP_TO_EDGE,[zK]:J.MIRRORED_REPEAT},c0={[j9]:J.NEAREST,[IK]:J.NEAREST_MIPMAP_NEAREST,[t8]:J.NEAREST_MIPMAP_LINEAR,[iJ]:J.LINEAR,[i7]:J.LINEAR_MIPMAP_NEAREST,[y9]:J.LINEAR_MIPMAP_LINEAR},x0={[yK]:J.NEVER,[H$]:J.ALWAYS,[vK]:J.LESS,[K$]:J.LEQUAL,[fK]:J.EQUAL,[W$]:J.GEQUAL,[hK]:J.GREATER,[bK]:J.NOTEQUAL};function QJ(A,M){if(M.type===B9&&Q.has("OES_texture_float_linear")===!1&&(M.magFilter===iJ||M.magFilter===i7||M.magFilter===t8||M.magFilter===y9||M.minFilter===iJ||M.minFilter===i7||M.minFilter===t8||M.minFilter===y9))T0("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.");if(J.texParameteri(A,J.TEXTURE_WRAP_S,$J[M.wrapS]),J.texParameteri(A,J.TEXTURE_WRAP_T,$J[M.wrapT]),A===J.TEXTURE_3D||A===J.TEXTURE_2D_ARRAY)J.texParameteri(A,J.TEXTURE_WRAP_R,$J[M.wrapR]);if(J.texParameteri(A,J.TEXTURE_MAG_FILTER,c0[M.magFilter]),J.texParameteri(A,J.TEXTURE_MIN_FILTER,c0[M.minFilter]),M.compareFunction)J.texParameteri(A,J.TEXTURE_COMPARE_MODE,J.COMPARE_REF_TO_TEXTURE),J.texParameteri(A,J.TEXTURE_COMPARE_FUNC,x0[M.compareFunction]);if(Q.has("EXT_texture_filter_anisotropic")===!0){if(M.magFilter===j9)return;if(M.minFilter!==t8&&M.minFilter!==y9)return;if(M.type===B9&&Q.has("OES_texture_float_linear")===!1)return;if(M.anisotropy>1||Z.get(M).__currentAnisotropy){let h=Q.get("EXT_texture_filter_anisotropic");J.texParameterf(A,h.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(M.anisotropy,K.getMaxAnisotropy())),Z.get(M).__currentAnisotropy=M.anisotropy}}}function t(A,M){let h=!1;if(A.__webglInit===void 0)A.__webglInit=!0,M.addEventListener("dispose",S),P(M);let J0=M.source,e=D.get(J0);if(e===void 0)e={},D.set(J0,e);let X0=$0(M);if(X0!==A.__cacheKey){if(e[X0]===void 0)e[X0]={texture:J.createTexture(),usedTimes:0},H.memory.textures++,h=!0;e[X0].usedTimes++;let E0=e[A.__cacheKey];if(E0!==void 0){if(e[A.__cacheKey].usedTimes--,E0.usedTimes===0)x(M)}A.__cacheKey=X0,A.__webglTexture=e[X0].texture}return h}function W0(A,M,h){return Math.floor(Math.floor(A/h)/M)}function U0(A,M,h,J0){let X0=A.updateRanges;if(X0.length===0)$.texSubImage2D(J.TEXTURE_2D,0,0,0,M.width,M.height,h,J0,M.data);else{X0.sort((T,s)=>T.start-s.start);let E0=0;for(let T=1;T<X0.length;T++){let s=X0[E0],u=X0[T],Z0=s.start+s.count,H0=W0(u.start,M.width,4),F0=W0(s.start,M.width,4);if(u.start<=Z0+1&&H0===F0&&W0(u.start+u.count-1,M.width,4)===H0)s.count=Math.max(s.count,u.start+u.count-s.start);else++E0,X0[E0]=u}X0.length=E0+1;let l=$.getParameter(J.UNPACK_ROW_LENGTH),o=$.getParameter(J.UNPACK_SKIP_PIXELS),G0=$.getParameter(J.UNPACK_SKIP_ROWS);$.pixelStorei(J.UNPACK_ROW_LENGTH,M.width);for(let T=0,s=X0.length;T<s;T++){let u=X0[T],Z0=Math.floor(u.start/4),H0=Math.ceil(u.count/4),F0=Z0%M.width,j0=Math.floor(Z0/M.width),w0=H0,R0=1;$.pixelStorei(J.UNPACK_SKIP_PIXELS,F0),$.pixelStorei(J.UNPACK_SKIP_ROWS,j0),$.texSubImage2D(J.TEXTURE_2D,0,F0,j0,w0,1,h,J0,M.data)}A.clearUpdateRanges(),$.pixelStorei(J.UNPACK_ROW_LENGTH,l),$.pixelStorei(J.UNPACK_SKIP_PIXELS,o),$.pixelStorei(J.UNPACK_SKIP_ROWS,G0)}}function z0(A,M,h){let J0=J.TEXTURE_2D;if(M.isDataArrayTexture||M.isCompressedArrayTexture)J0=J.TEXTURE_2D_ARRAY;if(M.isData3DTexture)J0=J.TEXTURE_3D;let e=t(A,M),X0=M.source;$.bindTexture(J0,A.__webglTexture,J.TEXTURE0+h);let E0=Z.get(X0);if(X0.version!==E0.__version||e===!0){if($.activeTexture(J.TEXTURE0+h),(typeof ImageBitmap<"u"&&M.image instanceof ImageBitmap)===!1){let R0=e0.getPrimaries(e0.workingColorSpace),f0=M.colorSpace===Z8?null:e0.getPrimaries(M.colorSpace),u0=M.colorSpace===Z8||R0===f0?J.NONE:J.BROWSER_DEFAULT_WEBGL;$.pixelStorei(J.UNPACK_FLIP_Y_WEBGL,M.flipY),$.pixelStorei(J.UNPACK_PREMULTIPLY_ALPHA_WEBGL,M.premultiplyAlpha),$.pixelStorei(J.UNPACK_COLORSPACE_CONVERSION_WEBGL,u0)}$.pixelStorei(J.UNPACK_ALIGNMENT,M.unpackAlignment);let o=z(M.image,!1,K.maxTextureSize);o=p0(M,o);let G0=W.convert(M.format,M.colorSpace),T=W.convert(M.type),s=C(M.internalFormat,G0,T,M.normalized,M.colorSpace,M.isVideoTexture);QJ(J0,M);let u,Z0=M.mipmaps,H0=M.isVideoTexture!==!0,F0=E0.__version===void 0||e===!0,j0=X0.dataReady,w0=I(M,o);if(M.isDepthTexture){if(s=O(M.format===f9,M.type),F0)if(H0)$.texStorage2D(J.TEXTURE_2D,1,s,o.width,o.height);else $.texImage2D(J.TEXTURE_2D,0,s,o.width,o.height,0,G0,T,null)}else if(M.isDataTexture)if(Z0.length>0){if(H0&&F0)$.texStorage2D(J.TEXTURE_2D,w0,s,Z0[0].width,Z0[0].height);for(let R0=0,f0=Z0.length;R0<f0;R0++)if(u=Z0[R0],H0){if(j0)$.texSubImage2D(J.TEXTURE_2D,R0,0,0,u.width,u.height,G0,T,u.data)}else $.texImage2D(J.TEXTURE_2D,R0,s,u.width,u.height,0,G0,T,u.data);M.generateMipmaps=!1}else if(H0){if(F0)$.texStorage2D(J.TEXTURE_2D,w0,s,o.width,o.height);if(j0)U0(M,o,G0,T)}else $.texImage2D(J.TEXTURE_2D,0,s,o.width,o.height,0,G0,T,o.data);else if(M.isCompressedTexture)if(M.isCompressedArrayTexture){if(H0&&F0)$.texStorage3D(J.TEXTURE_2D_ARRAY,w0,s,Z0[0].width,Z0[0].height,o.depth);for(let R0=0,f0=Z0.length;R0<f0;R0++)if(u=Z0[R0],M.format!==z9)if(G0!==null)if(H0){if(j0)if(M.layerUpdates.size>0){let u0=s$(u.width,u.height,M.format,M.type);for(let M0 of M.layerUpdates){let UJ=u.data.subarray(M0*u0/u.data.BYTES_PER_ELEMENT,(M0+1)*u0/u.data.BYTES_PER_ELEMENT);$.compressedTexSubImage3D(J.TEXTURE_2D_ARRAY,R0,0,0,M0,u.width,u.height,1,G0,UJ)}}else $.compressedTexSubImage3D(J.TEXTURE_2D_ARRAY,R0,0,0,0,u.width,u.height,o.depth,G0,u.data)}else $.compressedTexImage3D(J.TEXTURE_2D_ARRAY,R0,s,u.width,u.height,o.depth,0,u.data,0,0);else T0("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else if(H0){if(j0)$.texSubImage3D(J.TEXTURE_2D_ARRAY,R0,0,0,0,u.width,u.height,o.depth,G0,T,u.data)}else $.texImage3D(J.TEXTURE_2D_ARRAY,R0,s,u.width,u.height,o.depth,0,G0,T,u.data);if(M.layerUpdates.size>0)M.clearLayerUpdates()}else{if(H0&&F0)$.texStorage2D(J.TEXTURE_2D,w0,s,Z0[0].width,Z0[0].height);for(let R0=0,f0=Z0.length;R0<f0;R0++)if(u=Z0[R0],M.format!==z9)if(G0!==null)if(H0){if(j0)$.compressedTexSubImage2D(J.TEXTURE_2D,R0,0,0,u.width,u.height,G0,u.data)}else $.compressedTexImage2D(J.TEXTURE_2D,R0,s,u.width,u.height,0,u.data);else T0("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else if(H0){if(j0)$.texSubImage2D(J.TEXTURE_2D,R0,0,0,u.width,u.height,G0,T,u.data)}else $.texImage2D(J.TEXTURE_2D,R0,s,u.width,u.height,0,G0,T,u.data)}else if(M.isDataArrayTexture)if(H0){if(F0)$.texStorage3D(J.TEXTURE_2D_ARRAY,w0,s,o.width,o.height,o.depth);if(j0)if(M.layerUpdates.size>0){let R0=s$(o.width,o.height,M.format,M.type);for(let f0 of M.layerUpdates){let u0=o.data.subarray(f0*R0/o.data.BYTES_PER_ELEMENT,(f0+1)*R0/o.data.BYTES_PER_ELEMENT);$.texSubImage3D(J.TEXTURE_2D_ARRAY,0,0,0,f0,o.width,o.height,1,G0,T,u0)}M.clearLayerUpdates()}else $.texSubImage3D(J.TEXTURE_2D_ARRAY,0,0,0,0,o.width,o.height,o.depth,G0,T,o.data)}else $.texImage3D(J.TEXTURE_2D_ARRAY,0,s,o.width,o.height,o.depth,0,G0,T,o.data);else if(M.isData3DTexture)if(H0){if(F0)$.texStorage3D(J.TEXTURE_3D,w0,s,o.width,o.height,o.depth);if(j0)$.texSubImage3D(J.TEXTURE_3D,0,0,0,0,o.width,o.height,o.depth,G0,T,o.data)}else $.texImage3D(J.TEXTURE_3D,0,s,o.width,o.height,o.depth,0,G0,T,o.data);else if(M.isFramebufferTexture){if(F0)if(H0)$.texStorage2D(J.TEXTURE_2D,w0,s,o.width,o.height);else{let{width:R0,height:f0}=o;for(let u0=0;u0<w0;u0++)$.texImage2D(J.TEXTURE_2D,u0,s,R0,f0,0,G0,T,null),R0>>=1,f0>>=1}}else if(M.isHTMLTexture){if("texElementImage2D"in J){let R0=J.canvas;if(!R0.hasAttribute("layoutsubtree"))R0.setAttribute("layoutsubtree","true");if(o.parentNode!==R0){R0.appendChild(o),E.add(M),R0.onpaint=(f0)=>{let u0=f0.changedElements;for(let M0 of E)if(u0.includes(M0.image))M0.needsUpdate=!0},R0.requestPaint();return}if(J.texElementImage2D.length===3)J.texElementImage2D(J.TEXTURE_2D,J.RGBA8,o);else{let{RGBA:u0,RGBA:M0,UNSIGNED_BYTE:UJ}=J;J.texElementImage2D(J.TEXTURE_2D,0,u0,M0,UJ,o)}J.texParameteri(J.TEXTURE_2D,J.TEXTURE_MIN_FILTER,J.LINEAR),J.texParameteri(J.TEXTURE_2D,J.TEXTURE_WRAP_S,J.CLAMP_TO_EDGE),J.texParameteri(J.TEXTURE_2D,J.TEXTURE_WRAP_T,J.CLAMP_TO_EDGE)}}else if(Z0.length>0){if(H0&&F0){let R0=VJ(Z0[0]);$.texStorage2D(J.TEXTURE_2D,w0,s,R0.width,R0.height)}for(let R0=0,f0=Z0.length;R0<f0;R0++)if(u=Z0[R0],H0){if(j0)$.texSubImage2D(J.TEXTURE_2D,R0,0,0,G0,T,u)}else $.texImage2D(J.TEXTURE_2D,R0,s,G0,T,u);M.generateMipmaps=!1}else if(H0){if(F0){let R0=VJ(o);$.texStorage2D(J.TEXTURE_2D,w0,s,R0.width,R0.height)}if(j0)$.texSubImage2D(J.TEXTURE_2D,0,0,0,G0,T,o)}else $.texImage2D(J.TEXTURE_2D,0,s,G0,T,o);if(B(M)&&M.mipmapsAutoUpdate===!0)V(J0);if(E0.__version=X0.version,M.onUpdate)M.onUpdate(M)}A.__version=M.version}function V0(A,M,h){if(M.image.length!==6)return;let J0=t(A,M),e=M.source;$.bindTexture(J.TEXTURE_CUBE_MAP,A.__webglTexture,J.TEXTURE0+h);let X0=Z.get(e);if(e.version!==X0.__version||J0===!0){$.activeTexture(J.TEXTURE0+h);let E0=e0.getPrimaries(e0.workingColorSpace),l=M.colorSpace===Z8?null:e0.getPrimaries(M.colorSpace),o=M.colorSpace===Z8||E0===l?J.NONE:J.BROWSER_DEFAULT_WEBGL;$.pixelStorei(J.UNPACK_FLIP_Y_WEBGL,M.flipY),$.pixelStorei(J.UNPACK_PREMULTIPLY_ALPHA_WEBGL,M.premultiplyAlpha),$.pixelStorei(J.UNPACK_ALIGNMENT,M.unpackAlignment),$.pixelStorei(J.UNPACK_COLORSPACE_CONVERSION_WEBGL,o);let G0=M.isCompressedTexture||M.image[0].isCompressedTexture,T=M.image[0]&&M.image[0].isDataTexture,s=[];for(let M0=0;M0<6;M0++){if(!G0&&!T)s[M0]=z(M.image[M0],!0,K.maxCubemapSize);else s[M0]=T?M.image[M0].image:M.image[M0];s[M0]=p0(M,s[M0])}let u=s[0],Z0=W.convert(M.format,M.colorSpace),H0=W.convert(M.type),F0=C(M.internalFormat,Z0,H0,M.normalized,M.colorSpace),j0=M.isVideoTexture!==!0,w0=X0.__version===void 0||J0===!0,R0=e.dataReady,f0=I(M,u);QJ(J.TEXTURE_CUBE_MAP,M);let u0;if(M.isDepthTexture){if(F0=O(M.format===f9,M.type),w0)if(j0)$.texStorage2D(J.TEXTURE_CUBE_MAP,1,F0,u.width,u.height);else for(let M0=0;M0<6;M0++)$.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+M0,0,F0,u.width,u.height,0,Z0,H0,null)}else if(G0){if(j0&&w0)$.texStorage2D(J.TEXTURE_CUBE_MAP,f0,F0,u.width,u.height);for(let M0=0;M0<6;M0++){u0=s[M0].mipmaps;for(let UJ=0;UJ<u0.length;UJ++){let IJ=u0[UJ];if(M.format!==z9)if(Z0!==null)if(j0){if(R0)$.compressedTexSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+M0,UJ,0,0,IJ.width,IJ.height,Z0,IJ.data)}else $.compressedTexImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+M0,UJ,F0,IJ.width,IJ.height,0,IJ.data);else T0("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()");else if(j0){if(R0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+M0,UJ,0,0,IJ.width,IJ.height,Z0,H0,IJ.data)}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+M0,UJ,F0,IJ.width,IJ.height,0,Z0,H0,IJ.data)}}}else{if(u0=M.mipmaps,j0&&w0){if(u0.length>0)f0++;let M0=VJ(s[0]);$.texStorage2D(J.TEXTURE_CUBE_MAP,f0,F0,M0.width,M0.height)}for(let M0=0;M0<6;M0++)if(T){if(j0){if(R0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+M0,0,0,0,s[M0].width,s[M0].height,Z0,H0,s[M0].data)}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+M0,0,F0,s[M0].width,s[M0].height,0,Z0,H0,s[M0].data);for(let UJ=0;UJ<u0.length;UJ++){let F9=u0[UJ].image[M0].image;if(j0){if(R0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+M0,UJ+1,0,0,F9.width,F9.height,Z0,H0,F9.data)}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+M0,UJ+1,F0,F9.width,F9.height,0,Z0,H0,F9.data)}}else{if(j0){if(R0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+M0,0,0,0,Z0,H0,s[M0])}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+M0,0,F0,Z0,H0,s[M0]);for(let UJ=0;UJ<u0.length;UJ++){let IJ=u0[UJ];if(j0){if(R0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+M0,UJ+1,0,0,Z0,H0,IJ.image[M0])}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+M0,UJ+1,F0,Z0,H0,IJ.image[M0])}}}if(B(M)&&M.mipmapsAutoUpdate===!0)V(J.TEXTURE_CUBE_MAP);if(X0.__version=e.version,M.onUpdate)M.onUpdate(M)}A.__version=M.version}function h0(A,M,h,J0,e,X0){let E0=W.convert(h.format,h.colorSpace),l=W.convert(h.type),o=C(h.internalFormat,E0,l,h.normalized,h.colorSpace),G0=Z.get(M),T=Z.get(h);if(T.__renderTarget=M,!G0.__hasExternalTextures){let s=Math.max(1,M.width>>X0),u=Math.max(1,M.height>>X0);if(e===J.TEXTURE_3D||e===J.TEXTURE_2D_ARRAY)$.texImage3D(e,X0,o,s,u,M.depth,0,E0,l,null);else $.texImage2D(e,X0,o,s,u,0,E0,l,null)}if($.bindFramebuffer(J.FRAMEBUFFER,A),YJ(M))Y.framebufferTexture2DMultisampleEXT(J.FRAMEBUFFER,J0,e,T.__webglTexture,0,D0(M));else if(e===J.TEXTURE_2D||e>=J.TEXTURE_CUBE_MAP_POSITIVE_X&&e<=J.TEXTURE_CUBE_MAP_NEGATIVE_Z)J.framebufferTexture2D(J.FRAMEBUFFER,J0,e,T.__webglTexture,X0);$.bindFramebuffer(J.FRAMEBUFFER,null)}function S0(A,M,h){if(J.bindRenderbuffer(J.RENDERBUFFER,A),M.depthBuffer){let J0=M.depthTexture,e=J0&&J0.isDepthTexture?J0.type:null,X0=O(M.stencilBuffer,e),E0=M.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT;if(YJ(M))Y.renderbufferStorageMultisampleEXT(J.RENDERBUFFER,D0(M),X0,M.width,M.height);else if(h)J.renderbufferStorageMultisample(J.RENDERBUFFER,D0(M),X0,M.width,M.height);else J.renderbufferStorage(J.RENDERBUFFER,X0,M.width,M.height);J.framebufferRenderbuffer(J.FRAMEBUFFER,E0,J.RENDERBUFFER,A)}else{let J0=M.textures;for(let e=0;e<J0.length;e++){let X0=J0[e],E0=W.convert(X0.format,X0.colorSpace),l=W.convert(X0.type),o=C(X0.internalFormat,E0,l,X0.normalized,X0.colorSpace);if(YJ(M))Y.renderbufferStorageMultisampleEXT(J.RENDERBUFFER,D0(M),o,M.width,M.height);else if(h)J.renderbufferStorageMultisample(J.RENDERBUFFER,D0(M),o,M.width,M.height);else J.renderbufferStorage(J.RENDERBUFFER,o,M.width,M.height)}}J.bindRenderbuffer(J.RENDERBUFFER,null)}function i0(A,M,h){let J0=M.isWebGLCubeRenderTarget===!0;if($.bindFramebuffer(J.FRAMEBUFFER,A),!(M.depthTexture&&M.depthTexture.isDepthTexture))throw Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let e=Z.get(M.depthTexture);e.__renderTarget=M;let X0=J0?M.depthTexture.image[0]:M.depthTexture.image;if(!e.__webglTexture||X0.width!==M.width||X0.height!==M.height)X0.width=M.width,X0.height=M.height,M.depthTexture.needsUpdate=!0;if(J0)L0(M.depthTexture,0);else I0(M.depthTexture,0);let E0=e.__webglTexture,l=D0(M),o=J0?J.TEXTURE_CUBE_MAP_POSITIVE_X+h:J.TEXTURE_2D,G0=M.depthTexture.format===f9?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT;if(M.depthTexture.format===S8)if(YJ(M))Y.framebufferTexture2DMultisampleEXT(J.FRAMEBUFFER,G0,o,E0,0,l);else J.framebufferTexture2D(J.FRAMEBUFFER,G0,o,E0,0);else if(M.depthTexture.format===f9)if(YJ(M))Y.framebufferTexture2DMultisampleEXT(J.FRAMEBUFFER,G0,o,E0,0,l);else J.framebufferTexture2D(J.FRAMEBUFFER,G0,o,E0,0);else throw Error("THREE.WebGLTextures: Unknown depthTexture format.")}function a0(A){let M=Z.get(A),h=A.isWebGLCubeRenderTarget===!0;if(M.__boundDepthTexture!==A.depthTexture){let J0=A.depthTexture;if(M.__depthDisposeCallback)M.__depthDisposeCallback();if(J0){let e=()=>{delete M.__boundDepthTexture,delete M.__depthDisposeCallback,J0.removeEventListener("dispose",e)};J0.addEventListener("dispose",e),M.__depthDisposeCallback=e}M.__boundDepthTexture=J0}if(A.depthTexture&&!M.__autoAllocateDepthBuffer)if(h)for(let J0=0;J0<6;J0++)i0(M.__webglFramebuffer[J0],A,J0);else if(A.texture.mipmaps.length>0)i0(M.__webglFramebuffer[0],A,0);else i0(M.__webglFramebuffer,A,0);else if(h){M.__webglDepthbuffer=[];for(let J0=0;J0<6;J0++)if($.bindFramebuffer(J.FRAMEBUFFER,M.__webglFramebuffer[J0]),M.__webglDepthbuffer[J0]===void 0)M.__webglDepthbuffer[J0]=J.createRenderbuffer(),S0(M.__webglDepthbuffer[J0],A,!1);else{let e=A.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT,X0=M.__webglDepthbuffer[J0];J.bindRenderbuffer(J.RENDERBUFFER,X0),J.framebufferRenderbuffer(J.FRAMEBUFFER,e,J.RENDERBUFFER,X0)}}else{if(A.texture.mipmaps.length>0)$.bindFramebuffer(J.FRAMEBUFFER,M.__webglFramebuffer[0]);else $.bindFramebuffer(J.FRAMEBUFFER,M.__webglFramebuffer);if(M.__webglDepthbuffer===void 0)M.__webglDepthbuffer=J.createRenderbuffer(),S0(M.__webglDepthbuffer,A,!1);else{let e=A.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT,X0=M.__webglDepthbuffer;J.bindRenderbuffer(J.RENDERBUFFER,X0),J.framebufferRenderbuffer(J.FRAMEBUFFER,e,J.RENDERBUFFER,X0)}}$.bindFramebuffer(J.FRAMEBUFFER,null)}function KJ(A,M,h){let J0=Z.get(A);if(M!==void 0)h0(J0.__webglFramebuffer,A,A.texture,J.COLOR_ATTACHMENT0,J.TEXTURE_2D,0);if(h!==void 0)a0(A)}function v(A){let M=A.texture,h=Z.get(A),J0=Z.get(M);A.addEventListener("dispose",p),P(A);let e=A.textures,X0=A.isWebGLCubeRenderTarget===!0,E0=e.length>1;if(!E0){if(J0.__webglTexture===void 0)J0.__webglTexture=J.createTexture();J0.__version=M.version,H.memory.textures++}if(X0){h.__webglFramebuffer=[];for(let l=0;l<6;l++)if(M.mipmaps.length>0){h.__webglFramebuffer[l]=[];for(let o=0;o<M.mipmaps.length;o++)h.__webglFramebuffer[l][o]=J.createFramebuffer()}else h.__webglFramebuffer[l]=J.createFramebuffer()}else{if(M.mipmaps.length>0){h.__webglFramebuffer=[];for(let l=0;l<M.mipmaps.length;l++)h.__webglFramebuffer[l]=J.createFramebuffer()}else h.__webglFramebuffer=J.createFramebuffer();if(E0)for(let l=0,o=e.length;l<o;l++){let G0=Z.get(e[l]);if(G0.__webglTexture===void 0)G0.__webglTexture=J.createTexture(),H.memory.textures++}if(A.samples>0&&YJ(A)===!1){h.__webglMultisampledFramebuffer=J.createFramebuffer(),h.__webglColorRenderbuffer=[],$.bindFramebuffer(J.FRAMEBUFFER,h.__webglMultisampledFramebuffer);for(let l=0;l<e.length;l++){let o=e[l];h.__webglColorRenderbuffer[l]=J.createRenderbuffer(),J.bindRenderbuffer(J.RENDERBUFFER,h.__webglColorRenderbuffer[l]);let G0=W.convert(o.format,o.colorSpace),T=W.convert(o.type),s=C(o.internalFormat,G0,T,o.normalized,o.colorSpace,A.isXRRenderTarget===!0),u=D0(A);J.renderbufferStorageMultisample(J.RENDERBUFFER,u,s,A.width,A.height),J.framebufferRenderbuffer(J.FRAMEBUFFER,J.COLOR_ATTACHMENT0+l,J.RENDERBUFFER,h.__webglColorRenderbuffer[l])}if(J.bindRenderbuffer(J.RENDERBUFFER,null),A.depthBuffer)h.__webglDepthRenderbuffer=J.createRenderbuffer(),S0(h.__webglDepthRenderbuffer,A,!0);$.bindFramebuffer(J.FRAMEBUFFER,null)}}if(X0){$.bindTexture(J.TEXTURE_CUBE_MAP,J0.__webglTexture),QJ(J.TEXTURE_CUBE_MAP,M);for(let l=0;l<6;l++)if(M.mipmaps.length>0)for(let o=0;o<M.mipmaps.length;o++)h0(h.__webglFramebuffer[l][o],A,M,J.COLOR_ATTACHMENT0,J.TEXTURE_CUBE_MAP_POSITIVE_X+l,o);else h0(h.__webglFramebuffer[l],A,M,J.COLOR_ATTACHMENT0,J.TEXTURE_CUBE_MAP_POSITIVE_X+l,0);if(B(M))V(J.TEXTURE_CUBE_MAP);else if(M.mipmaps.length>0)J.texParameteri(J.TEXTURE_CUBE_MAP,J.TEXTURE_MAX_LEVEL,M.mipmaps.length-1);$.unbindTexture()}else if(E0){for(let l=0,o=e.length;l<o;l++){let G0=e[l],T=Z.get(G0),s=J.TEXTURE_2D;if(A.isWebGL3DRenderTarget||A.isWebGLArrayRenderTarget)s=A.isWebGL3DRenderTarget?J.TEXTURE_3D:J.TEXTURE_2D_ARRAY;if($.bindTexture(s,T.__webglTexture),QJ(s,G0),h0(h.__webglFramebuffer,A,G0,J.COLOR_ATTACHMENT0+l,s,0),B(G0))V(s)}$.unbindTexture()}else{let l=J.TEXTURE_2D;if(A.isWebGL3DRenderTarget||A.isWebGLArrayRenderTarget)l=A.isWebGL3DRenderTarget?J.TEXTURE_3D:J.TEXTURE_2D_ARRAY;if($.bindTexture(l,J0.__webglTexture),QJ(l,M),M.mipmaps.length>0)for(let o=0;o<M.mipmaps.length;o++)h0(h.__webglFramebuffer[o],A,M,J.COLOR_ATTACHMENT0,l,o);else h0(h.__webglFramebuffer,A,M,J.COLOR_ATTACHMENT0,l,0);if(B(M))V(l);else if(M.mipmaps.length>0)J.texParameteri(l,J.TEXTURE_MAX_LEVEL,M.mipmaps.length-1);$.unbindTexture()}if(A.depthBuffer)a0(A)}function LJ(A){let M=A.textures;for(let h=0,J0=M.length;h<J0;h++){let e=M[h];if(B(e)&&e.mipmapsAutoUpdate===!0){let X0=_(A),E0=Z.get(e).__webglTexture;$.bindTexture(X0,E0),V(X0),$.unbindTexture()}}}let d0=[];function OJ(A){if(A.samples>0){if(YJ(A)===!1){let{textures:M,width:h,height:J0}=A,e=J.COLOR_BUFFER_BIT,X0=A.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT,E0=Z.get(A),l=M.length>1;if(l)for(let G0=0;G0<M.length;G0++)$.bindFramebuffer(J.FRAMEBUFFER,E0.__webglMultisampledFramebuffer),J.framebufferRenderbuffer(J.FRAMEBUFFER,J.COLOR_ATTACHMENT0+G0,J.RENDERBUFFER,null),$.bindFramebuffer(J.FRAMEBUFFER,E0.__webglFramebuffer),J.framebufferTexture2D(J.DRAW_FRAMEBUFFER,J.COLOR_ATTACHMENT0+G0,J.TEXTURE_2D,null,0);if($.bindFramebuffer(J.READ_FRAMEBUFFER,E0.__webglMultisampledFramebuffer),A.texture.mipmaps.length>0)$.bindFramebuffer(J.DRAW_FRAMEBUFFER,E0.__webglFramebuffer[0]);else $.bindFramebuffer(J.DRAW_FRAMEBUFFER,E0.__webglFramebuffer);for(let G0=0;G0<M.length;G0++){if(A.resolveDepthBuffer){if(A.depthBuffer)e|=J.DEPTH_BUFFER_BIT;if(A.stencilBuffer&&A.resolveStencilBuffer)e|=J.STENCIL_BUFFER_BIT}if(l){J.framebufferRenderbuffer(J.READ_FRAMEBUFFER,J.COLOR_ATTACHMENT0,J.RENDERBUFFER,E0.__webglColorRenderbuffer[G0]);let T=Z.get(M[G0]).__webglTexture;J.framebufferTexture2D(J.DRAW_FRAMEBUFFER,J.COLOR_ATTACHMENT0,J.TEXTURE_2D,T,0)}if(J.blitFramebuffer(0,0,h,J0,0,0,h,J0,e,J.NEAREST),X===!0){if(d0.length=0,d0.push(J.COLOR_ATTACHMENT0+G0),A.depthBuffer&&A.storeMultisampledDepthBuffer===!1)d0.push(X0);J.invalidateFramebuffer(J.READ_FRAMEBUFFER,d0)}}if($.bindFramebuffer(J.READ_FRAMEBUFFER,null),$.bindFramebuffer(J.DRAW_FRAMEBUFFER,null),l)for(let G0=0;G0<M.length;G0++){$.bindFramebuffer(J.FRAMEBUFFER,E0.__webglMultisampledFramebuffer),J.framebufferRenderbuffer(J.FRAMEBUFFER,J.COLOR_ATTACHMENT0+G0,J.RENDERBUFFER,E0.__webglColorRenderbuffer[G0]);let T=Z.get(M[G0]).__webglTexture;$.bindFramebuffer(J.FRAMEBUFFER,E0.__webglFramebuffer),J.framebufferTexture2D(J.DRAW_FRAMEBUFFER,J.COLOR_ATTACHMENT0+G0,J.TEXTURE_2D,T,0)}$.bindFramebuffer(J.DRAW_FRAMEBUFFER,E0.__webglMultisampledFramebuffer)}else if(A.depthBuffer&&A.storeMultisampledDepthBuffer===!1&&X){let M=A.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT;J.invalidateFramebuffer(J.DRAW_FRAMEBUFFER,[M])}}}function D0(A){return Math.min(K.maxSamples,A.samples)}function YJ(A){let M=Z.get(A);return A.samples>0&&Q.has("WEBGL_multisampled_render_to_texture")===!0&&M.__useRenderToTexture!==!1}function b0(A){let M=H.render.frame;if(N.get(A)!==M)N.set(A,M),A.update()}function p0(A,M){let{colorSpace:h,format:J0,type:e}=A;if(A.isCompressedTexture===!0||A.isVideoTexture===!0)return M;if(h!==$$&&h!==Z8)if(e0.getTransfer(h)===NJ){if(J0!==z9||e!==$9)T0("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.")}else g0("WebGLTextures: Unsupported texture color space:",h);return M}function VJ(A){if(typeof HTMLImageElement<"u"&&A instanceof HTMLImageElement)U.width=A.naturalWidth||A.width,U.height=A.naturalHeight||A.height;else if(typeof VideoFrame<"u"&&A instanceof VideoFrame)U.width=A.displayWidth,U.height=A.displayHeight;else U.width=A.width,U.height=A.height;return U}this.allocateTextureUnit=i,this.resetTextureUnits=r,this.getTextureUnits=Q0,this.setTextureUnits=B0,this.setTexture2D=I0,this.setTexture2DArray=y0,this.setTexture3D=v0,this.setTextureCube=L0,this.rebindTextures=KJ,this.setupRenderTarget=v,this.updateRenderTargetMipmap=LJ,this.updateMultisampleRenderTarget=OJ,this.setupDepthRenderbuffer=a0,this.setupFrameBufferTexture=h0,this.useMultisampledRTT=YJ,this.dispose=c}function sN(J,Q){function $(Z,K=Z8){let W,H=e0.getTransfer(K);if(Z===$9)return J.UNSIGNED_BYTE;if(Z===kQ)return J.UNSIGNED_SHORT_4_4_4_4;if(Z===LQ)return J.UNSIGNED_SHORT_5_5_5_1;if(Z===CK)return J.UNSIGNED_INT_5_9_9_9_REV;if(Z===PK)return J.UNSIGNED_INT_10F_11F_11F_REV;if(Z===AK)return J.BYTE;if(Z===_K)return J.SHORT;if(Z===e8)return J.UNSIGNED_SHORT;if(Z===MQ)return J.INT;if(Z===v9)return J.UNSIGNED_INT;if(Z===B9)return J.FLOAT;if(Z===G9)return J.HALF_FLOAT;if(Z===wK)return J.ALPHA;if(Z===TK)return J.RGB;if(Z===z9)return J.RGBA;if(Z===S8)return J.DEPTH_COMPONENT;if(Z===f9)return J.DEPTH_STENCIL;if(Z===SK)return J.RED;if(Z===VQ)return J.RED_INTEGER;if(Z===$8)return J.RG;if(Z===BQ)return J.RG_INTEGER;if(Z===zQ)return J.RGBA_INTEGER;if(Z===o7||Z===a7||Z===r7||Z===t7)if(H===NJ)if(W=Q.get("WEBGL_compressed_texture_s3tc_srgb"),W!==null){if(Z===o7)return W.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(Z===a7)return W.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(Z===r7)return W.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(Z===t7)return W.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(W=Q.get("WEBGL_compressed_texture_s3tc"),W!==null){if(Z===o7)return W.COMPRESSED_RGB_S3TC_DXT1_EXT;if(Z===a7)return W.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(Z===r7)return W.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(Z===t7)return W.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(Z===IQ||Z===AQ||Z===_Q||Z===CQ)if(W=Q.get("WEBGL_compressed_texture_pvrtc"),W!==null){if(Z===IQ)return W.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(Z===AQ)return W.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(Z===_Q)return W.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(Z===CQ)return W.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(Z===PQ||Z===wQ||Z===TQ||Z===SQ||Z===jQ||Z===e7||Z===yQ)if(W=Q.get("WEBGL_compressed_texture_etc"),W!==null){if(Z===PQ||Z===wQ)return H===NJ?W.COMPRESSED_SRGB8_ETC2:W.COMPRESSED_RGB8_ETC2;if(Z===TQ)return H===NJ?W.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:W.COMPRESSED_RGBA8_ETC2_EAC;if(Z===SQ)return W.COMPRESSED_R11_EAC;if(Z===jQ)return W.COMPRESSED_SIGNED_R11_EAC;if(Z===e7)return W.COMPRESSED_RG11_EAC;if(Z===yQ)return W.COMPRESSED_SIGNED_RG11_EAC}else return null;if(Z===vQ||Z===fQ||Z===hQ||Z===bQ||Z===xQ||Z===gQ||Z===pQ||Z===mQ||Z===lQ||Z===dQ||Z===uQ||Z===cQ||Z===nQ||Z===sQ)if(W=Q.get("WEBGL_compressed_texture_astc"),W!==null){if(Z===vQ)return H===NJ?W.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:W.COMPRESSED_RGBA_ASTC_4x4_KHR;if(Z===fQ)return H===NJ?W.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:W.COMPRESSED_RGBA_ASTC_5x4_KHR;if(Z===hQ)return H===NJ?W.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:W.COMPRESSED_RGBA_ASTC_5x5_KHR;if(Z===bQ)return H===NJ?W.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:W.COMPRESSED_RGBA_ASTC_6x5_KHR;if(Z===xQ)return H===NJ?W.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:W.COMPRESSED_RGBA_ASTC_6x6_KHR;if(Z===gQ)return H===NJ?W.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:W.COMPRESSED_RGBA_ASTC_8x5_KHR;if(Z===pQ)return H===NJ?W.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:W.COMPRESSED_RGBA_ASTC_8x6_KHR;if(Z===mQ)return H===NJ?W.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:W.COMPRESSED_RGBA_ASTC_8x8_KHR;if(Z===lQ)return H===NJ?W.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:W.COMPRESSED_RGBA_ASTC_10x5_KHR;if(Z===dQ)return H===NJ?W.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:W.COMPRESSED_RGBA_ASTC_10x6_KHR;if(Z===uQ)return H===NJ?W.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:W.COMPRESSED_RGBA_ASTC_10x8_KHR;if(Z===cQ)return H===NJ?W.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:W.COMPRESSED_RGBA_ASTC_10x10_KHR;if(Z===nQ)return H===NJ?W.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:W.COMPRESSED_RGBA_ASTC_12x10_KHR;if(Z===sQ)return H===NJ?W.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:W.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(Z===iQ||Z===oQ||Z===aQ)if(W=Q.get("EXT_texture_compression_bptc"),W!==null){if(Z===iQ)return H===NJ?W.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:W.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(Z===oQ)return W.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(Z===aQ)return W.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(Z===rQ||Z===tQ||Z===J6||Z===eQ)if(W=Q.get("EXT_texture_compression_rgtc"),W!==null){if(Z===rQ)return W.COMPRESSED_RED_RGTC1_EXT;if(Z===tQ)return W.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(Z===J6)return W.COMPRESSED_RED_GREEN_RGTC2_EXT;if(Z===eQ)return W.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;if(Z===Q8)return J.UNSIGNED_INT_24_8;return J[Z]!==void 0?J[Z]:null}return{convert:$}}var iN=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,oN=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;class uW{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(J,Q){if(this.texture===null){let $=new E6(J.texture);if(J.depthNear!==Q.depthNear||J.depthFar!==Q.depthFar)this.depthNear=J.depthNear,this.depthFar=J.depthFar;this.texture=$}}getMesh(J){if(this.texture!==null){if(this.mesh===null){let Q=J.cameras[0].viewport,$=new A9({vertexShader:iN,fragmentShader:oN,uniforms:{depthColor:{value:this.texture},depthWidth:{value:Q.z},depthHeight:{value:Q.w}}});this.mesh=new xJ(new W8(20,20),$)}}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class cW extends I9{constructor(J,Q){super();let $=this,Z=null,K=1,W=null,H="local-floor",Y=1,X=null,U=null,N=null,E=null,G=null,D=null,R=typeof XRWebGLBinding<"u",k=new uW,F={},q=Q.getContextAttributes(),z=null,B=null,V=[],_=[],C=new Y0,O=null,I=null,P=new nJ;P.viewport=new DJ;let f=new nJ;f.viewport=new DJ;let S=[P,f],p=new l$,a=null,w=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(i){let $0=V[i];if($0===void 0)$0=new Q7,V[i]=$0;return $0.getTargetRaySpace()},this.getControllerGrip=function(i){let $0=V[i];if($0===void 0)$0=new Q7,V[i]=$0;return $0.getGripSpace()},this.getHand=function(i){let $0=V[i];if($0===void 0)$0=new Q7,V[i]=$0;return $0.getHandSpace()};function c(i){let $0=_.indexOf(i.inputSource);if($0===-1)return;let I0=V[$0];if(I0!==void 0)I0.update(i.inputSource,i.frame,X||W),I0.dispatchEvent({type:i.type,data:i.inputSource})}function n(){Z.removeEventListener("select",c),Z.removeEventListener("selectstart",c),Z.removeEventListener("selectend",c),Z.removeEventListener("squeeze",c),Z.removeEventListener("squeezestart",c),Z.removeEventListener("squeezeend",c),Z.removeEventListener("end",n),Z.removeEventListener("inputsourceschange",x);for(let i=0;i<V.length;i++){let $0=_[i];if($0===null)continue;_[i]=null,V[i].disconnect($0)}a=null,w=null,k.reset();for(let i in F)delete F[i];if(J.setRenderTarget(z),G=null,E=null,N=null,Z=null,B=null,B0.stop(),$.isPresenting=!1,J.setPixelRatio(O),J.setSize(C.width,C.height,!1),I!==null){let i=I.camera;i.fov=I.fov,i.zoom=I.zoom,i.updateProjectionMatrix(),I=null}$.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(i){if(K=i,$.isPresenting===!0)T0("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(i){if(H=i,$.isPresenting===!0)T0("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return X||W},this.setReferenceSpace=function(i){X=i},this.getBaseLayer=function(){return E!==null?E:G},this.getBinding=function(){if(N===null&&R)N=new XRWebGLBinding(Z,Q);return N},this.getFrame=function(){return D},this.getSession=function(){return Z},this.setSession=async function(i){if(Z=i,Z!==null){if(z=J.getRenderTarget(),Z.addEventListener("select",c),Z.addEventListener("selectstart",c),Z.addEventListener("selectend",c),Z.addEventListener("squeeze",c),Z.addEventListener("squeezestart",c),Z.addEventListener("squeezeend",c),Z.addEventListener("end",n),Z.addEventListener("inputsourceschange",x),q.xrCompatible!==!0)await Q.makeXRCompatible();if(O=J.getPixelRatio(),J.getSize(C),!(R&&("createProjectionLayer"in XRWebGLBinding.prototype))){let I0={antialias:q.antialias,alpha:!0,depth:q.depth,stencil:q.stencil,framebufferScaleFactor:K};G=new XRWebGLLayer(Z,Q,I0),Z.updateRenderState({baseLayer:G}),J.setPixelRatio(1),J.setSize(G.framebufferWidth,G.framebufferHeight,!1),B=new oJ(G.framebufferWidth,G.framebufferHeight,{format:z9,type:$9,colorSpace:J.outputColorSpace,stencilBuffer:q.stencil,resolveDepthBuffer:G.ignoreDepthValues===!1,resolveStencilBuffer:G.ignoreDepthValues===!1,storeMultisampledDepthBuffer:G.ignoreDepthValues===!1,storeMultisampledStencilBuffer:G.ignoreDepthValues===!1})}else{let I0=null,y0=null,v0=null;if(q.depth)v0=q.stencil?Q.DEPTH24_STENCIL8:Q.DEPTH_COMPONENT24,I0=q.stencil?f9:S8,y0=q.stencil?Q8:v9;let L0={colorFormat:Q.RGBA8,depthFormat:v0,scaleFactor:K};N=this.getBinding(),E=N.createProjectionLayer(L0),Z.updateRenderState({layers:[E]}),J.setPixelRatio(1),J.setSize(E.textureWidth,E.textureHeight,!1),B=new oJ(E.textureWidth,E.textureHeight,{format:z9,type:$9,depthTexture:new x9(E.textureWidth,E.textureHeight,y0,void 0,void 0,void 0,void 0,void 0,void 0,I0),stencilBuffer:q.stencil,colorSpace:J.outputColorSpace,samples:q.antialias?4:0,resolveDepthBuffer:E.ignoreDepthValues===!1,resolveStencilBuffer:E.ignoreDepthValues===!1,storeMultisampledDepthBuffer:E.ignoreDepthValues===!1,storeMultisampledStencilBuffer:E.ignoreDepthValues===!1})}B.isXRRenderTarget=!0,this.setFoveation(Y),X=null,W=await Z.requestReferenceSpace(H),B0.setContext(Z),B0.start(),$.isPresenting=!0,$.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(Z!==null)return Z.environmentBlendMode},this.getDepthTexture=function(){return k.getDepthTexture()};function x(i){for(let $0=0;$0<i.removed.length;$0++){let I0=i.removed[$0],y0=_.indexOf(I0);if(y0>=0)_[y0]=null,V[y0].disconnect(I0)}for(let $0=0;$0<i.added.length;$0++){let I0=i.added[$0],y0=_.indexOf(I0);if(y0===-1){for(let L0=0;L0<V.length;L0++)if(L0>=_.length){_.push(I0),y0=L0;break}else if(_[L0]===null){_[L0]=I0,y0=L0;break}if(y0===-1)break}let v0=V[y0];if(v0)v0.connect(I0)}}function K0(i,$0){if($0===null)i.matrixWorld.copy(i.matrix);else i.matrixWorld.multiplyMatrices($0.matrixWorld,i.matrix);i.matrixWorldInverse.copy(i.matrixWorld).invert()}this.updateCamera=function(i){if(Z===null)return;let{near:$0,far:I0}=i;if(k.texture!==null){if(k.depthNear>0)$0=k.depthNear;if(k.depthFar>0)I0=k.depthFar}if(p.near=f.near=P.near=$0,p.far=f.far=P.far=I0,a!==p.near||w!==p.far)Z.updateRenderState({depthNear:p.near,depthFar:p.far}),a=p.near,w=p.far;p.layers.mask=i.layers.mask|6,P.layers.mask=p.layers.mask&-5,f.layers.mask=p.layers.mask&-3;let y0=i.parent,v0=p.cameras;K0(p,y0);for(let L0=0;L0<v0.length;L0++)K0(v0[L0],y0);if(p.projectionMatrix.copy(P.projectionMatrix),p.projectionMatrixInverse.copy(P.projectionMatrixInverse),I===null&&i.isPerspectiveCamera)I={camera:i,fov:i.fov,zoom:i.zoom};d(i,p,y0)};function d(i,$0,I0){if(I0===null)i.matrix.copy($0.matrixWorld);else i.matrix.copy(I0.matrixWorld),i.matrix.invert(),i.matrix.multiply($0.matrixWorld);if(i.matrix.decompose(i.position,i.quaternion,i.scale),i.updateMatrixWorld(!0),i.projectionMatrix.copy($0.projectionMatrix),i.projectionMatrixInverse.copy($0.projectionMatrixInverse),i.isPerspectiveCamera)i.fov=m7*2*Math.atan(1/i.projectionMatrix.elements[5]),i.zoom=1}this.getCamera=function(){return p},this.getFoveation=function(){if(E===null&&G===null)return;return Y},this.setFoveation=function(i){if(Y=i,E!==null)E.fixedFoveation=i;if(G!==null&&G.fixedFoveation!==void 0)G.fixedFoveation=i},this.hasDepthSensing=function(){return k.texture!==null},this.getDepthSensingMesh=function(){return k.getMesh(p)},this.getCameraTexture=function(i){return F[i]};let r=null;function Q0(i,$0){if(U=$0.getViewerPose(X||W),D=$0,U!==null){let I0=U.views;if(G!==null)J.setRenderTargetFramebuffer(B,G.framebuffer),J.setRenderTarget(B);let y0=!1;if(I0.length!==p.cameras.length)p.cameras.length=0,y0=!0;for(let c0=0;c0<I0.length;c0++){let x0=I0[c0],QJ=null;if(G!==null)QJ=G.getViewport(x0);else{let W0=N.getViewSubImage(E,x0);if(QJ=W0.viewport,c0===0)J.setRenderTargetTextures(B,W0.colorTexture,W0.depthStencilTexture),J.setRenderTarget(B)}let t=S[c0];if(t===void 0)t=new nJ,t.layers.enable(c0),t.viewport=new DJ,S[c0]=t;if(t.matrix.fromArray(x0.transform.matrix),t.matrix.decompose(t.position,t.quaternion,t.scale),t.projectionMatrix.fromArray(x0.projectionMatrix),t.projectionMatrixInverse.copy(t.projectionMatrix).invert(),t.viewport.set(QJ.x,QJ.y,QJ.width,QJ.height),c0===0)p.matrix.copy(t.matrix),p.matrix.decompose(p.position,p.quaternion,p.scale);if(y0===!0)p.cameras.push(t)}let v0=Z.enabledFeatures;if(v0&&v0.includes("depth-sensing")&&Z.depthUsage=="gpu-optimized"&&R){N=$.getBinding();let c0=N.getDepthInformation(I0[0]);if(c0&&c0.isValid&&c0.texture)k.init(c0,Z.renderState)}if(v0&&v0.includes("camera-access")&&R){J.state.unbindTexture(),N=$.getBinding();for(let c0=0;c0<I0.length;c0++){let x0=I0[c0].camera;if(x0){let QJ=F[x0];if(!QJ)QJ=new E6,F[x0]=QJ;let t=N.getCameraImage(x0);QJ.sourceTexture=t}}}}for(let I0=0;I0<V.length;I0++){let y0=_[I0],v0=V[I0];if(y0!==null&&v0!==void 0)v0.update(y0,$0,X||W)}if(r)r(i,$0);if($0.detectedPlanes)$.dispatchEvent({type:"planesdetected",data:$0});D=null}let B0=new wW;B0.setAnimationLoop(Q0),this.setAnimationLoop=function(i){r=i},this.dispose=function(){}}}var aN=new JJ,nW=new m0;nW.set(-1,0,0,0,1,0,0,0,1);function rN(J,Q){function $(F,q){if(F.matrixAutoUpdate===!0)F.updateMatrix();q.value.copy(F.matrix)}function Z(F,q){if(q.color.getRGB(F.fogColor.value,C$(J)),q.isFog)F.fogNear.value=q.near,F.fogFar.value=q.far;else if(q.isFogExp2)F.fogDensity.value=q.density}function K(F,q,z,B,V){if(q.isNodeMaterial)q.uniformsNeedUpdate=!1;else if(q.isMeshBasicMaterial)W(F,q);else if(q.isMeshLambertMaterial){if(W(F,q),q.envMap)F.envMapIntensity.value=q.envMapIntensity}else if(q.isMeshToonMaterial)W(F,q),E(F,q);else if(q.isMeshPhongMaterial){if(W(F,q),N(F,q),q.envMap)F.envMapIntensity.value=q.envMapIntensity}else if(q.isMeshStandardMaterial){if(W(F,q),G(F,q),q.isMeshPhysicalMaterial)D(F,q,V)}else if(q.isMeshMatcapMaterial)W(F,q),R(F,q);else if(q.isMeshDepthMaterial)W(F,q);else if(q.isMeshDistanceMaterial)W(F,q),k(F,q);else if(q.isMeshNormalMaterial)W(F,q);else if(q.isLineBasicMaterial){if(H(F,q),q.isLineDashedMaterial)Y(F,q)}else if(q.isPointsMaterial)X(F,q,z,B);else if(q.isSpriteMaterial)U(F,q);else if(q.isShadowMaterial)F.color.value.copy(q.color),F.opacity.value=q.opacity;else if(q.isShaderMaterial)q.uniformsNeedUpdate=!1}function W(F,q){if(F.opacity.value=q.opacity,q.color)F.diffuse.value.copy(q.color);if(q.emissive)F.emissive.value.copy(q.emissive).multiplyScalar(q.emissiveIntensity);if(q.map)F.map.value=q.map,$(q.map,F.mapTransform);if(q.alphaMap)F.alphaMap.value=q.alphaMap,$(q.alphaMap,F.alphaMapTransform);if(q.bumpMap){if(F.bumpMap.value=q.bumpMap,$(q.bumpMap,F.bumpMapTransform),F.bumpScale.value=q.bumpScale,q.side===pJ)F.bumpScale.value*=-1}if(q.normalMap){if(F.normalMap.value=q.normalMap,$(q.normalMap,F.normalMapTransform),F.normalScale.value.copy(q.normalScale),q.side===pJ)F.normalScale.value.negate()}if(q.displacementMap)F.displacementMap.value=q.displacementMap,$(q.displacementMap,F.displacementMapTransform),F.displacementScale.value=q.displacementScale,F.displacementBias.value=q.displacementBias;if(q.emissiveMap)F.emissiveMap.value=q.emissiveMap,$(q.emissiveMap,F.emissiveMapTransform);if(q.specularMap)F.specularMap.value=q.specularMap,$(q.specularMap,F.specularMapTransform);if(q.alphaTest>0)F.alphaTest.value=q.alphaTest;let z=Q.get(q),B=z.envMap,V=z.envMapRotation;if(B){if(F.envMap.value=B,F.envMapRotation.value.setFromMatrix4(aN.makeRotationFromEuler(V)).transpose(),B.isCubeTexture&&B.isRenderTargetTexture===!1)F.envMapRotation.value.premultiply(nW);F.reflectivity.value=q.reflectivity,F.ior.value=q.ior,F.refractionRatio.value=q.refractionRatio}if(q.lightMap)F.lightMap.value=q.lightMap,F.lightMapIntensity.value=q.lightMapIntensity,$(q.lightMap,F.lightMapTransform);if(q.aoMap)F.aoMap.value=q.aoMap,F.aoMapIntensity.value=q.aoMapIntensity,$(q.aoMap,F.aoMapTransform)}function H(F,q){if(F.diffuse.value.copy(q.color),F.opacity.value=q.opacity,q.map)F.map.value=q.map,$(q.map,F.mapTransform)}function Y(F,q){F.dashSize.value=q.dashSize,F.totalSize.value=q.dashSize+q.gapSize,F.scale.value=q.scale}function X(F,q,z,B){if(F.diffuse.value.copy(q.color),F.opacity.value=q.opacity,F.size.value=q.size*z,F.scale.value=B*0.5,q.map)F.map.value=q.map,$(q.map,F.uvTransform);if(q.alphaMap)F.alphaMap.value=q.alphaMap,$(q.alphaMap,F.alphaMapTransform);if(q.alphaTest>0)F.alphaTest.value=q.alphaTest}function U(F,q){if(F.diffuse.value.copy(q.color),F.opacity.value=q.opacity,F.rotation.value=q.rotation,q.map)F.map.value=q.map,$(q.map,F.mapTransform);if(q.alphaMap)F.alphaMap.value=q.alphaMap,$(q.alphaMap,F.alphaMapTransform);if(q.alphaTest>0)F.alphaTest.value=q.alphaTest}function N(F,q){F.specular.value.copy(q.specular),F.shininess.value=Math.max(q.shininess,0.0001)}function E(F,q){if(q.gradientMap)F.gradientMap.value=q.gradientMap}function G(F,q){if(F.metalness.value=q.metalness,q.metalnessMap)F.metalnessMap.value=q.metalnessMap,$(q.metalnessMap,F.metalnessMapTransform);if(F.roughness.value=q.roughness,q.roughnessMap)F.roughnessMap.value=q.roughnessMap,$(q.roughnessMap,F.roughnessMapTransform);if(q.envMap)F.envMapIntensity.value=q.envMapIntensity}function D(F,q,z){if(F.ior.value=q.ior,q.diffuseRoughness>0){if(F.diffuseRoughness.value=q.diffuseRoughness,q.diffuseRoughnessMap)F.diffuseRoughnessMap.value=q.diffuseRoughnessMap,$(q.diffuseRoughnessMap,F.diffuseRoughnessMapTransform)}if(q.sheen>0){if(F.sheenColor.value.copy(q.sheenColor).multiplyScalar(q.sheen),F.sheenRoughness.value=q.sheenRoughness,q.sheenColorMap)F.sheenColorMap.value=q.sheenColorMap,$(q.sheenColorMap,F.sheenColorMapTransform);if(q.sheenRoughnessMap)F.sheenRoughnessMap.value=q.sheenRoughnessMap,$(q.sheenRoughnessMap,F.sheenRoughnessMapTransform)}if(q.clearcoat>0){if(F.clearcoat.value=q.clearcoat,F.clearcoatRoughness.value=q.clearcoatRoughness,q.clearcoatMap)F.clearcoatMap.value=q.clearcoatMap,$(q.clearcoatMap,F.clearcoatMapTransform);if(q.clearcoatRoughnessMap)F.clearcoatRoughnessMap.value=q.clearcoatRoughnessMap,$(q.clearcoatRoughnessMap,F.clearcoatRoughnessMapTransform);if(q.clearcoatNormalMap){if(F.clearcoatNormalMap.value=q.clearcoatNormalMap,$(q.clearcoatNormalMap,F.clearcoatNormalMapTransform),F.clearcoatNormalScale.value.copy(q.clearcoatNormalScale),q.side===pJ)F.clearcoatNormalScale.value.negate()}}if(q.dispersion>0)F.dispersion.value=q.dispersion;if(q.retroreflectivity>0)F.retroreflectivity.value=q.retroreflectivity;if(q.iridescence>0){if(F.iridescence.value=q.iridescence,F.iridescenceIOR.value=q.iridescenceIOR,F.iridescenceThicknessMinimum.value=q.iridescenceThicknessMinimum,F.iridescenceThicknessMaximum.value=q.iridescenceThicknessMaximum,q.iridescenceMap)F.iridescenceMap.value=q.iridescenceMap,$(q.iridescenceMap,F.iridescenceMapTransform);if(q.iridescenceThicknessMap)F.iridescenceThicknessMap.value=q.iridescenceThicknessMap,$(q.iridescenceThicknessMap,F.iridescenceThicknessMapTransform)}if(q.transmission>0){if(F.transmission.value=q.transmission,F.transmissionSamplerMap.value=z.texture,F.transmissionSamplerSize.value.set(z.width,z.height),q.transmissionMap)F.transmissionMap.value=q.transmissionMap,$(q.transmissionMap,F.transmissionMapTransform);if(F.thickness.value=q.thickness,q.thicknessMap)F.thicknessMap.value=q.thicknessMap,$(q.thicknessMap,F.thicknessMapTransform);F.attenuationDistance.value=q.attenuationDistance,F.attenuationColor.value.copy(q.attenuationColor)}if(q.anisotropy>0){if(F.anisotropyVector.value.set(q.anisotropy*Math.cos(q.anisotropyRotation),q.anisotropy*Math.sin(q.anisotropyRotation)),q.anisotropyMap)F.anisotropyMap.value=q.anisotropyMap,$(q.anisotropyMap,F.anisotropyMapTransform)}if(F.specularIntensity.value=q.specularIntensity,F.specularColor.value.copy(q.specularColor),q.specularColorMap)F.specularColorMap.value=q.specularColorMap,$(q.specularColorMap,F.specularColorMapTransform);if(q.specularIntensityMap)F.specularIntensityMap.value=q.specularIntensityMap,$(q.specularIntensityMap,F.specularIntensityMapTransform)}function R(F,q){if(q.matcap)F.matcap.value=q.matcap}function k(F,q){let z=Q.get(q).light;F.referencePosition.value.setFromMatrixPosition(z.matrixWorld),F.nearDistance.value=z.shadow.camera.near,F.farDistance.value=z.shadow.camera.far}return{refreshFogUniforms:Z,refreshMaterialUniforms:K}}function tN(J,Q,$,Z){let K={},W={};function H(z,B){let V=B.program;Z.uniformBlockBinding(z,V,K[z.id])}function Y(z,B){let V=K[z.id];if(V===void 0)R(z),V=X(z),K[z.id]=V,z.addEventListener("dispose",F);let _=B.program;Z.updateUBOMapping(z,_);let C=Q.render.frame;if(W[z.id]!==C)U(z),W[z.id]=C}function X(z){let B=J.createBuffer(),V=z.__size,_=z.usage;return J.bindBuffer(J.UNIFORM_BUFFER,B),J.bufferData(J.UNIFORM_BUFFER,V,_),J.bindBuffer(J.UNIFORM_BUFFER,null),B}function U(z){let B=K[z.id],V=z.uniforms,_=z.__cache;J.bindBuffer(J.UNIFORM_BUFFER,B);for(let C=0,O=V.length;C<O;C++){let I=V[C];if(Array.isArray(I))for(let P=0,f=I.length;P<f;P++)N(I[P],C,P,_);else N(I,C,0,_)}J.bindBuffer(J.UNIFORM_BUFFER,null)}function N(z,B,V,_){if(G(z,B,V,_)===!0){let{__offset:C,value:O}=z;if(Array.isArray(O)){let I=0;for(let P=0;P<O.length;P++){let f=O[P],S=k(f,!0);E(f,z.__data,I),I+=S.storage/Float32Array.BYTES_PER_ELEMENT}}else E(O,z.__data,0);J.bufferSubData(J.UNIFORM_BUFFER,C,z.__data)}}function E(z,B,V){if(typeof z==="number"||typeof z==="boolean")B[V]=z;else if(z.isMatrix3)B[V]=z.elements[0],B[V+1]=z.elements[1],B[V+2]=z.elements[2],B[V+3]=0,B[V+4]=z.elements[3],B[V+5]=z.elements[4],B[V+6]=z.elements[5],B[V+7]=0,B[V+8]=z.elements[6],B[V+9]=z.elements[7],B[V+10]=z.elements[8],B[V+11]=0;else if(ArrayBuffer.isView(z))B.set(z.subarray(0,B.length-V),V);else z.toArray(B,V)}function G(z,B,V,_){let C=z.value,O=B+"_"+V;if(Array.isArray(C)){if(_[O]===void 0)_[O]=[];let I=_[O],P=!1;for(let f=0;f<C.length;f++)if(D(C[f],I,f)===!0)P=!0;return P}return D(C,_,O)}function D(z,B,V){if(B[V]===void 0){if(typeof z==="number"||typeof z==="boolean")B[V]=z;else if(ArrayBuffer.isView(z))B[V]=z.slice();else B[V]=z.clone();return!0}else{let _=B[V];if(typeof z==="number"||typeof z==="boolean"){if(_!==z)return B[V]=z,!0}else if(ArrayBuffer.isView(z))return!0;else if(_.equals(z)===!1)return _.copy(z),!0}return!1}function R(z){let B=z.uniforms,V=0,_=16;for(let O=0,I=B.length;O<I;O++){let P=Array.isArray(B[O])?B[O]:[B[O]];for(let f=0,S=P.length;f<S;f++){let p=P[f],a=Array.isArray(p.value)?p.value:[p.value],w=Array.isArray(B[O])||Array.isArray(p.value),c=V;for(let x=0,K0=a.length;x<K0;x++){let d=a[x],r=k(d,w),Q0=V%_,B0=Q0%r.boundary,i=Q0+B0;if(V+=B0,i!==0&&_-i<r.storage)V+=_-i;if(x===0)c=V;V+=r.storage}let n=p.type==="int"?Int32Array:p.type==="uint"?Uint32Array:Float32Array;p.__data=new n((V-c)/Float32Array.BYTES_PER_ELEMENT),p.__offset=c}}let C=V%_;if(C>0)V+=_-C;return z.__size=V,z.__cache={},this}function k(z,B){let V={boundary:0,storage:0};if(typeof z==="number"||typeof z==="boolean")V.boundary=4,V.storage=4;else if(z.isVector2)V.boundary=8,V.storage=8;else if(z.isVector3||z.isColor)V.boundary=16,V.storage=12;else if(z.isVector4)V.boundary=16,V.storage=16;else if(z.isMatrix3)V.boundary=16,V.storage=48;else if(z.isMatrix4)V.boundary=16,V.storage=64;else if(z.isTexture)T0("WebGLRenderer: Texture samplers can not be part of an uniforms group.");else if(ArrayBuffer.isView(z))V.boundary=16,V.storage=z.byteLength;else T0("WebGLRenderer: Unsupported uniform value type.",z);if(B===!0)V.boundary=16,V.storage=Math.ceil(V.storage/16)*16;return V}function F(z){let B=z.target;B.removeEventListener("dispose",F),J.deleteBuffer(K[B.id]),delete K[B.id],delete W[B.id]}function q(){for(let z in K)J.deleteBuffer(K[z]);K={},W={}}return{bind:H,update:Y,dispose:q}}var eN=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),N9=null;function J5(){if(N9===null)N9=new Y6(eN,16,16,$8,G9),N9.name="DFG_LUT",N9.minFilter=iJ,N9.magFilter=iJ,N9.wrapS=s7,N9.wrapT=s7,N9.generateMipmaps=!1,N9.needsUpdate=!0;return N9}class Q5{constructor(J={}){let{canvas:Q=xK(),context:$=null,depth:Z=!0,stencil:K=!1,alpha:W=!1,antialias:H=!1,premultipliedAlpha:Y=!0,preserveDrawingBuffer:X=!1,powerPreference:U="default",failIfMajorPerformanceCaveat:N=!1,reversedDepthBuffer:E=!1,outputBufferType:G=$9}=J;this.isWebGLRenderer=!0;let D;if($!==null){if(typeof WebGLRenderingContext<"u"&&$ instanceof WebGLRenderingContext)throw Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");D=$.getContextAttributes().alpha}else D=W;let R=G,k=new Set([zQ,BQ,VQ]),F=new Set([$9,v9,e8,Q8,kQ,LQ]),q=new Uint32Array(4),z=new Int32Array(4),B={textures:[],min:[],max:[],resolution:[]},V=null,_=null,C=[],O=[],I=null;this.domElement=Q,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=U9,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let P=this,f=!1,S=null,p=null,a=null,w=null;this._outputColorSpace=Q6;let c=0,n=0,x=null,K0=-1,d=null,r=new DJ,Q0=new DJ,B0=null,i=new o0(0),$0=0,I0=Q.width,y0=Q.height,v0=1,L0=null,$J=null,c0=new DJ(0,0,I0,y0),x0=new DJ(0,0,I0,y0),QJ=!1,t=new t9,W0=new X6,U0=!1,z0=!1,V0=new JJ,h0=new j,S0=new DJ,i0={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},a0=!1;function KJ(){return x===null?v0:1}let v=$;function LJ(L,y){return Q.getContext(L,y)}let d0,OJ,D0,YJ,b0,p0,VJ,A,M,h,J0,e,X0,E0,l,o,G0,T,s,u,Z0,H0,F0;try{let L={alpha:!0,depth:Z,stencil:K,antialias:H,premultipliedAlpha:Y,preserveDrawingBuffer:X,powerPreference:U,failIfMajorPerformanceCaveat:N};if("setAttribute"in Q)Q.setAttribute("data-engine",`three.js r${dZ}`);if(Q.addEventListener("webglcontextlost",R0,!1),Q.addEventListener("webglcontextrestored",f0,!1),Q.addEventListener("webglcontextcreationerror",u0,!1),v===null){if(v=LJ("webgl2",L),v===null)if(LJ("webgl2"))throw Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.");else throw Error("THREE.WebGLRenderer: Error creating WebGL context.")}j0()}catch(L){throw Q.removeEventListener("webglcontextlost",R0,!1),Q.removeEventListener("webglcontextrestored",f0,!1),Q.removeEventListener("webglcontextcreationerror",u0,!1),g0("WebGLRenderer: "+L.message),L}function j0(){if(d0=new NG(v),d0.init(),Z0=new sN(v,d0),OJ=new JG(v,d0,J,Z0),D0=new cN(v,d0),OJ.reversedDepthBuffer&&E)D0.buffers.depth.setReversed(!0);p=v.createFramebuffer(),a=v.createFramebuffer(),w=v.createFramebuffer(),YJ=new FG(v),b0=new SN,p0=new nN(v,d0,D0,b0,OJ,Z0,YJ),VJ=new GG(P),A=new OY(v),H0=new tU(v,A),M=new EG(v,A,YJ,H0),h=new OG(v,M,A,H0,YJ),T=new DG(v,OJ,p0),l=new QG(b0),J0=new TN(P,VJ,d0,OJ,H0,l),e=new rN(P,b0),X0=new yN,E0=new gN(d0),G0=new rU(P,VJ,D0,h,D,Y),o=new uN(P,h,OJ),F0=new tN(v,YJ,OJ,D0),s=new eU(v,d0,YJ),u=new qG(v,d0,YJ),YJ.programs=J0.programs,P.capabilities=OJ,P.extensions=d0,P.properties=b0,P.renderLists=X0,P.shadowMap=o,P.state=D0,P.info=YJ}if(R!==$9)I=new MG(R,Q.width,Q.height,H,Z,K);let w0=new cW(P,v);this.xr=w0,this.getContext=function(){return v},this.getContextAttributes=function(){return v.getContextAttributes()},this.forceContextLoss=function(){let L=d0.get("WEBGL_lose_context");if(L)L.loseContext()},this.forceContextRestore=function(){let L=d0.get("WEBGL_lose_context");if(L)L.restoreContext()},this.getPixelRatio=function(){return v0},this.setPixelRatio=function(L){if(L===void 0)return;v0=L,this.setSize(I0,y0,!1)},this.getSize=function(L){return L.set(I0,y0)},this.setSize=function(L,y,m=!0){if(w0.isPresenting){T0("WebGLRenderer: Can't change size while VR device is presenting.");return}if(I0=L,y0=y,Q.width=Math.floor(L*v0),Q.height=Math.floor(y*v0),m===!0)Q.style.width=L+"px",Q.style.height=y+"px";if(I!==null)I.setSize(Q.width,Q.height);this.setViewport(0,0,L,y)},this.getDrawingBufferSize=function(L){return L.set(I0*v0,y0*v0).floor()},this.setDrawingBufferSize=function(L,y,m){I0=L,y0=y,v0=m,Q.width=Math.floor(L*m),Q.height=Math.floor(y*m),this.setViewport(0,0,L,y)},this.setEffects=function(L){if(R===$9){g0("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(L){for(let y=0;y<L.length;y++)if(L[y].isOutputPass===!0){T0("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}I.setEffects(L||[])},this.getCurrentViewport=function(L){return L.copy(r)},this.getViewport=function(L){return L.copy(c0)},this.setViewport=function(L,y,m,b){if(L.isVector4)c0.set(L.x,L.y,L.z,L.w);else c0.set(L,y,m,b);D0.viewport(r.copy(c0).multiplyScalar(KJ()).round())},this.getScissor=function(L){return L.copy(x0)},this.setScissor=function(L,y,m,b){if(L.isVector4)x0.set(L.x,L.y,L.z,L.w);else x0.set(L,y,m,b);D0.scissor(Q0.copy(x0).multiplyScalar(KJ()).round())},this.getScissorTest=function(){return QJ},this.setScissorTest=function(L){D0.setScissorTest(QJ=L)},this.setOpaqueSort=function(L){L0=L},this.setTransparentSort=function(L){$J=L},this.getClearColor=function(L){return L.copy(G0.getClearColor())},this.setClearColor=function(){G0.setClearColor(...arguments)},this.getClearAlpha=function(){return G0.getClearAlpha()},this.setClearAlpha=function(){G0.setClearAlpha(...arguments)},this.clear=function(L=!0,y=!0,m=!0){let b=0;if(L){let g=!1;if(x!==null){let q0=x.texture.format;g=k.has(q0)}if(g){let q0=x.texture.type,A0=F.has(q0),N0=G0.getClearColor(),k0=G0.getClearAlpha(),P0=N0.r,l0=N0.g,r0=N0.b;if(A0)q[0]=P0,q[1]=l0,q[2]=r0,q[3]=k0,v.clearBufferuiv(v.COLOR,0,q);else z[0]=P0,z[1]=l0,z[2]=r0,z[3]=k0,v.clearBufferiv(v.COLOR,0,z)}else b|=v.COLOR_BUFFER_BIT}if(y)b|=v.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0);if(m)b|=v.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295);if(b!==0)v.clear(b)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(L){L.setRenderer(this),S=L},this.dispose=function(){Q.removeEventListener("webglcontextlost",R0,!1),Q.removeEventListener("webglcontextrestored",f0,!1),Q.removeEventListener("webglcontextcreationerror",u0,!1),G0.dispose(),X0.dispose(),E0.dispose(),p0.dispose(),b0.dispose(),VJ.dispose(),h.dispose(),M.dispose(),H0.dispose(),F0.dispose(),J0.dispose(),w0.dispose(),w0.removeEventListener("sessionstart",e$),w0.removeEventListener("sessionend",JZ),g9.stop()};function R0(L){L.preventDefault(),U$("WebGLRenderer: Context Lost."),f=!0}function f0(){U$("WebGLRenderer: Context Restored."),f=!1;let L=YJ.autoReset,y=o.enabled,m=o.autoUpdate,b=o.needsUpdate,g=o.type;j0(),YJ.autoReset=L,o.enabled=y,o.autoUpdate=m,o.needsUpdate=b,o.type=g}function u0(L){g0("WebGLRenderer: A WebGL context could not be created. Reason: ",L.statusMessage)}function M0(L){let y=L.target;y.removeEventListener("dispose",M0),UJ(y)}function UJ(L){IJ(L),b0.remove(L)}function IJ(L){let y=b0.get(L).programs;if(y!==void 0){if(y.forEach(function(m){J0.releaseProgram(m)}),L.isShaderMaterial)J0.releaseShaderCache(L)}}this.renderBufferDirect=function(L,y,m,b,g,q0){if(y===null)y=i0;let A0=g.isMesh&&g.matrixWorld.determinantAffine()<0,N0=JH(L,y,m,b,g);D0.setMaterial(b,A0);let k0=m.index,P0=1;if(b.wireframe===!0){if(k0=M.getWireframeAttribute(m),k0===void 0)return;P0=2}let l0=m.drawRange,r0=m.attributes.position,_0=l0.start*P0,t0=(l0.start+l0.count)*P0;if(q0!==null)_0=Math.max(_0,q0.start*P0),t0=Math.min(t0,(q0.start+q0.count)*P0);if(k0!==null)_0=Math.max(_0,0),t0=Math.min(t0,k0.count);else if(r0!==void 0&&r0!==null)_0=Math.max(_0,0),t0=Math.min(t0,r0.count);let MJ=t0-_0;if(MJ<0||MJ===1/0)return;H0.setup(g,b,N0,m,k0);let EJ,GJ=s;if(k0!==null)EJ=A.get(k0),GJ=u,GJ.setIndex(EJ);if(g.isMesh)if(b.wireframe===!0)D0.setLineWidth(b.wireframeLinewidth*KJ()),GJ.setMode(v.LINES);else GJ.setMode(v.TRIANGLES);else if(g.isLine){let wJ=b.linewidth;if(wJ===void 0)wJ=1;if(D0.setLineWidth(wJ*KJ()),g.isLineSegments)GJ.setMode(v.LINES);else if(g.isLineLoop)GJ.setMode(v.LINE_LOOP);else GJ.setMode(v.LINE_STRIP)}else if(g.isPoints)GJ.setMode(v.POINTS);else if(g.isSprite)GJ.setMode(v.TRIANGLES);if(g.isBatchedMesh)if(!d0.get("WEBGL_multi_draw")){let{_multiDrawStarts:wJ,_multiDrawCounts:C0,_multiDrawCount:bJ}=g,WJ=k0?A.get(k0).bytesPerElement:1,p9=b0.get(b).currentProgram.getUniforms();for(let TJ=0;TJ<bJ;TJ++)p9.setValue(v,"_gl_DrawID",TJ),GJ.render(wJ[TJ]/WJ,C0[TJ])}else GJ.renderMultiDraw(g._multiDrawStarts,g._multiDrawCounts,g._multiDrawCount);else if(g.isInstancedMesh)GJ.renderInstances(_0,MJ,g.count);else if(m.isInstancedBufferGeometry){let wJ=m._maxInstanceCount!==void 0?m._maxInstanceCount:1/0,C0=Math.min(m.instanceCount,wJ);GJ.renderInstances(_0,MJ,C0)}else GJ.render(_0,MJ)};function F9(L,y,m,b){if(S!==null&&L.isNodeMaterial)S.setObject(b,L);if(U0===!0)l.setState(L,m,!1);if(L.transparent===!0&&L.side===uJ&&L.forceSinglePass===!1)L.side=pJ,L.needsUpdate=!0,v8(L,y,b),L.side=P8,L.needsUpdate=!0,v8(L,y,b),L.side=uJ;else v8(L,y,b)}this.compile=function(L,y,m=null){if(m===null)m=L;if(S!==null)S.renderStart(L,y,m);if(_=E0.get(m),_.init(y),O.push(_),m.traverseVisible(function(g){if(g.isLight&&g.layers.test(y.layers)){if(_.pushLight(g),g.castShadow)_.pushShadow(g)}}),L!==m)L.traverseVisible(function(g){if(g.isLight&&g.layers.test(y.layers)){if(_.pushLight(g),g.castShadow)_.pushShadow(g)}});if(_.setupLights(),S!==null)S.updateLights(_.state.lightsArray);if(z0=this.localClippingEnabled,U0=l.init(this.clippingPlanes,z0),U0===!0)l.setGlobalState(this.clippingPlanes,y);if(S!==null)o.render(_.state.shadowsArray,m,y);let b=new Set;if(L.traverse(function(g){if(!(g.isMesh||g.isPoints||g.isLine||g.isSprite))return;let q0=g.material;if(q0)if(Array.isArray(q0))for(let A0=0;A0<q0.length;A0++){let N0=q0[A0];F9(N0,m,y,g),b.add(N0)}else F9(q0,m,y,g),b.add(q0)}),_=O.pop(),S!==null)S.renderEnd();return b},this.compileAsync=function(L,y,m=null){let b=this.compile(L,y,m);return new Promise((g)=>{function q0(){if(b.forEach(function(A0){let k0=b0.get(A0).currentProgram;if(k0===void 0||k0.isReady())b.delete(A0)}),b.size===0){g(L);return}setTimeout(q0,10)}if(d0.get("KHR_parallel_shader_compile")!==null)q0();else setTimeout(q0,10)})};let P6=null;function tW(L){if(P6)P6(L)}function e$(){g9.stop()}function JZ(){g9.start()}let g9=new wW;if(g9.setAnimationLoop(tW),typeof self<"u")g9.setContext(self);this.setAnimationLoop=function(L){P6=L,w0.setAnimationLoop(L),L===null?g9.stop():g9.start()},w0.addEventListener("sessionstart",e$),w0.addEventListener("sessionend",JZ),this.render=function(L,y){if(y!==void 0&&y.isCamera!==!0){g0("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(f===!0)return;if(S!==null)S.renderStart(L,y);let m=w0.enabled===!0&&w0.isPresenting===!0,b=I!==null&&(x===null||m)&&I.begin(P,x);if(L.matrixWorldAutoUpdate===!0)L.updateMatrixWorld();if(y.parent===null&&y.matrixWorldAutoUpdate===!0)y.updateMatrixWorld();if(w0.enabled===!0&&w0.isPresenting===!0&&(I===null||I.isCompositing()===!1)){if(w0.cameraAutoUpdate===!0)w0.updateCamera(y);y=w0.getCamera()}if(L.isScene===!0)L.onBeforeRender(P,L,y,x);if(_=E0.get(L,O.length),_.init(y),_.state.textureUnits=p0.getTextureUnits(),O.push(_),V0.multiplyMatrices(y.projectionMatrix,y.matrixWorldInverse),y.isArrayCamera)W0.setFromArrayCamera(y);else t.setFromProjectionMatrix(V0,X$,y.reversedDepth);if(z0=this.localClippingEnabled,U0=l.init(this.clippingPlanes,z0),V=X0.get(L,C.length),V.init(),C.push(V),this.info.render.frame++,w0.enabled===!0&&w0.isPresenting===!0){let A0=P.xr.getDepthSensingMesh();if(A0!==null)w6(A0,y,-1/0,P.sortObjects)}if(w6(L,y,0,P.sortObjects),V.finish(),S!==null)S.updateLights(_.state.lightsArray);if(P.sortObjects===!0)V.sort(L0,$J);if(a0=w0.enabled===!1||w0.isPresenting===!1||w0.hasDepthSensing()===!1,a0)G0.addToRenderList(V,L);if(this.info.autoReset===!0)this.info.reset();if(U0===!0)l.beginShadows();let g=_.state.shadowsArray;if(o.render(g,L,y),U0===!0)l.endShadows();if((b&&I.hasRenderPass())===!1){let{opaque:A0,transmissive:N0}=V;if(_.setupLights(),y.isArrayCamera){let k0=y.cameras;if(N0.length>0)for(let P0=0,l0=k0.length;P0<l0;P0++){let r0=k0[P0];$Z(A0,N0,L,r0)}if(a0)G0.render(L);for(let P0=0,l0=k0.length;P0<l0;P0++){let r0=k0[P0];QZ(V,L,r0,r0.viewport)}}else{if(N0.length>0)$Z(A0,N0,L,y);if(a0)G0.render(L);QZ(V,L,y)}}if(x!==null&&n===0)p0.updateMultisampleRenderTarget(x),p0.updateRenderTargetMipmap(x);if(b)I.end(P);if(L.isScene===!0)L.onAfterRender(P,L,y);if(H0.resetDefaultState(),K0=-1,d=null,O.pop(),O.length>0){if(_=O[O.length-1],p0.setTextureUnits(_.state.textureUnits),U0===!0)l.setGlobalState(P.clippingPlanes,_.state.camera)}else _=null;if(C.pop(),C.length>0)V=C[C.length-1];else V=null;if(S!==null)S.renderEnd()};function w6(L,y,m,b){if(L.visible===!1)return;if(L.layers.test(y.layers)){if(L.isGroup)m=L.renderOrder;else if(L.isLOD){if(L.autoUpdate===!0)L.update(y)}else if(L.isLight){if(_.pushLight(L),L.castShadow)_.pushShadow(L)}else if(L.isSprite){let A0=y.isArrayCamera?W0:t;if(!L.frustumCulled||L.intersectsFrustum(A0)){if(b)S0.setFromMatrixPosition(L.matrixWorld).applyMatrix4(V0);let N0=h.update(L),k0=L.material;if(k0.visible)V.push(L,N0,k0,m,S0.z,null,y)}}else if(L.isMesh||L.isLine||L.isPoints){let A0=y.isArrayCamera?W0:t;if(!L.frustumCulled||L.intersectsFrustum(A0)){let N0=h.update(L),k0=L.material;if(b){if(L.boundingSphere!==void 0){if(L.boundingSphere===null)L.computeBoundingSphere();S0.copy(L.boundingSphere.center)}else{if(N0.boundingSphere===null)N0.computeBoundingSphere();S0.copy(N0.boundingSphere.center)}S0.applyMatrix4(L.matrixWorld).applyMatrix4(V0)}if(Array.isArray(k0)){let P0=N0.groups;for(let l0=0,r0=P0.length;l0<r0;l0++){let _0=P0[l0],t0=k0[_0.materialIndex];if(t0&&t0.visible)V.push(L,N0,t0,m,S0.z,_0,y)}}else if(k0.visible)V.push(L,N0,k0,m,S0.z,null,y)}}}let q0=L.children;for(let A0=0,N0=q0.length;A0<N0;A0++)w6(q0[A0],y,m,b)}function QZ(L,y,m,b){let{opaque:g,transmissive:q0,transparent:A0}=L;if(_.setupLightsView(m),U0===!0)l.setGlobalState(P.clippingPlanes,m);if(b)D0.viewport(r.copy(b));if(g.length>0)q7(g,y,m);if(q0.length>0)q7(q0,y,m);if(A0.length>0)q7(A0,y,m);D0.buffers.depth.setTest(!0),D0.buffers.depth.setMask(!0),D0.buffers.color.setMask(!0),D0.setPolygonOffset(!1)}function $Z(L,y,m,b){if((m.isScene===!0?m.overrideMaterial:null)!==null)return;if(_.state.transmissionRenderTarget[b.id]===void 0){let _0=d0.has("EXT_color_buffer_half_float")||d0.has("EXT_color_buffer_float");_.state.transmissionRenderTarget[b.id]=new oJ(1,1,{generateMipmaps:!0,type:_0?G9:$9,minFilter:y9,samples:Math.max(4,OJ.samples),stencilBuffer:K,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:e0.workingColorSpace})}let q0=_.state.transmissionRenderTarget[b.id],A0=b.viewport||r;q0.setSize(A0.z*P.transmissionResolutionScale,A0.w*P.transmissionResolutionScale);let N0=P.getRenderTarget(),k0=P.getActiveCubeFace(),P0=P.getActiveMipmapLevel();if(P.setRenderTarget(q0),P.getClearColor(i),$0=P.getClearAlpha(),$0<1)P.setClearColor(16777215,0.5);if(P.clear(),a0)G0.render(m);let l0=P.toneMapping;P.toneMapping=U9;let r0=b.viewport;if(b.viewport!==void 0)b.viewport=void 0;if(_.setupLightsView(b),U0===!0)l.setGlobalState(P.clippingPlanes,b);if(q7(L,m,b),p0.updateMultisampleRenderTarget(q0),p0.updateRenderTargetMipmap(q0),d0.has("WEBGL_multisampled_render_to_texture")===!1){let _0=!1;for(let t0=0,MJ=y.length;t0<MJ;t0++){let EJ=y[t0],{object:GJ,geometry:wJ,material:C0,group:bJ}=EJ;if(C0.side===uJ&&GJ.layers.test(b.layers)){let WJ=C0.side;C0.side=pJ,C0.needsUpdate=!0,ZZ(GJ,m,b,wJ,C0,bJ),C0.side=WJ,C0.needsUpdate=!0,_0=!0}}if(_0===!0)p0.updateMultisampleRenderTarget(q0),p0.updateRenderTargetMipmap(q0)}if(P.setRenderTarget(N0,k0,P0),P.setClearColor(i,$0),r0!==void 0)b.viewport=r0;P.toneMapping=l0}function q7(L,y,m){let b=y.isScene===!0?y.overrideMaterial:null;for(let g=0,q0=L.length;g<q0;g++){let A0=L[g],{object:N0,geometry:k0,group:P0}=A0,l0=A0.material;if(l0.allowOverride===!0&&b!==null)l0=b;if(N0.layers.test(m.layers))ZZ(N0,y,m,k0,l0,P0)}}function ZZ(L,y,m,b,g,q0){if(S!==null&&g.isNodeMaterial)S.setObject(L,g);if(L.onBeforeRender(P,y,m,b,g,q0),L.modelViewMatrix.multiplyMatrices(m.matrixWorldInverse,L.matrixWorld),L.normalMatrix.getNormalMatrix(L.modelViewMatrix),g.onBeforeRender(P,y,m,b,L,q0),g.transparent===!0&&g.side===uJ&&g.forceSinglePass===!1)g.side=pJ,g.needsUpdate=!0,P.renderBufferDirect(m,y,b,g,L,q0),g.side=P8,g.needsUpdate=!0,P.renderBufferDirect(m,y,b,g,L,q0),g.side=uJ;else P.renderBufferDirect(m,y,b,g,L,q0);L.onAfterRender(P,y,m,b,g,q0)}function KZ(L){let y=0;for(let m of L)if(m.texture!==null)y++;return y}function v8(L,y,m){if(y.isScene!==!0)y=i0;let b=b0.get(L),g=_.state.lights,q0=_.state.shadowsArray,A0=g.state.version,N0=J0.getParameters(L,g.state,q0,y,m,_.state.lightProbeGridArray),k0=J0.getProgramCacheKey(N0),P0=b.programs;b.environment=L.isMeshStandardMaterial||L.isMeshLambertMaterial||L.isMeshPhongMaterial?y.environment:null,b.fog=y.fog;let l0=L.isMeshStandardMaterial||L.isMeshLambertMaterial&&!L.envMap||L.isMeshPhongMaterial&&!L.envMap;if(b.envMap=VJ.get(L.envMap||b.environment,l0),b.envMapRotation=b.environment!==null&&L.envMap===null?y.environmentRotation:L.envMapRotation,P0===void 0)L.addEventListener("dispose",M0),P0=new Map,b.programs=P0,b.programVariants=new Map;let r0=P0.get(k0);if(r0!==void 0){if(b.currentProgram===r0&&b.lightsStateVersion===A0)return HZ(L,N0),r0}else{if(N0.uniforms=J0.getUniforms(L),S!==null&&L.isNodeMaterial)S.build(L,m,N0);L.onBeforeCompile(N0,P),r0=J0.acquireProgram(N0,k0),P0.set(k0,r0),b.uniforms=N0.uniforms}let _0=b.uniforms;if(!L.isShaderMaterial&&!L.isRawShaderMaterial||L.clipping===!0)_0.clippingPlanes=l.uniform;if(HZ(L,N0),b.needsLights=$H(L),b.lightsStateVersion=A0,b.needsLights)_0.ambientLightColor.value=g.state.ambient,_0.lightProbe.value=g.state.probe,_0.sunLights.value=g.state.sun,_0.sunLightShadows.value=g.state.sunShadow,_0.directionalLights.value=g.state.directional,_0.directionalLightShadows.value=g.state.directionalShadow,_0.spotLights.value=g.state.spot,_0.spotLightShadows.value=g.state.spotShadow,_0.rectAreaLights.value=g.state.rectArea,_0.ltc_1.value=g.state.rectAreaLTC1,_0.ltc_2.value=g.state.rectAreaLTC2,_0.pointLights.value=g.state.point,_0.pointLightShadows.value=g.state.pointShadow,_0.hemisphereLights.value=g.state.hemi,_0.sunShadowMatrix.value=g.state.sunShadowMatrix,_0.sunShadowCascade.value=g.state.sunShadowCascade,_0.directionalShadowMatrix.value=g.state.directionalShadowMatrix,_0.spotLightMatrix.value=g.state.spotLightMatrix,_0.spotLightMap.value=g.state.spotLightMap,_0.pointShadowMatrix.value=g.state.pointShadowMatrix;return b.numLightProbeGrids=KZ(_.state.lightProbeGridArray),b.currentProgram=r0,b.uniformsList=null,r0}function eW(L,y,m,b,g){let q0=b0.get(L),A0=q0.currentProgram.id+","+b+","+g,N0=q0.programVariants.get(A0);if(N0===void 0)N0=v8(L,y,m),q0.programVariants.set(A0,N0);else q0.currentProgram=N0,q0.uniformsList=null,q0.outputColorSpace=b,q0.toneMapping=g;return N0}function WZ(L){if(L.uniformsList===null){let y=L.currentProgram.getUniforms();L.uniformsList=N7.seqWithValue(y.seq,L.uniforms)}return L.uniformsList}function HZ(L,y){let m=b0.get(L);m.outputColorSpace=y.outputColorSpace,m.batching=y.batching,m.batchingColor=y.batchingColor,m.instancing=y.instancing,m.instancingColor=y.instancingColor,m.instancingMorph=y.instancingMorph,m.skinning=y.skinning,m.morphTargets=y.morphTargets,m.morphNormals=y.morphNormals,m.morphColors=y.morphColors,m.morphTargetsCount=y.morphTargetsCount,m.numClippingPlanes=y.numClippingPlanes,m.numIntersection=y.numClipIntersection,m.vertexAlphas=y.vertexAlphas,m.vertexTangents=y.vertexTangents,m.toneMapping=y.toneMapping}function JH(L,y,m,b,g){if(y.isScene!==!0)y=i0;p0.resetTextureUnits();let q0=y.fog,A0=b.isMeshStandardMaterial||b.isMeshLambertMaterial||b.isMeshPhongMaterial?y.environment:null,N0=x===null?P.outputColorSpace:x.isXRRenderTarget===!0?x.texture.colorSpace:e0.workingColorSpace,k0=b.isMeshStandardMaterial||b.isMeshLambertMaterial&&!b.envMap||b.isMeshPhongMaterial&&!b.envMap,P0=VJ.get(b.envMap||A0,k0),l0=b.vertexColors===!0&&!!m.attributes.color&&m.attributes.color.itemSize===4,r0=!!m.attributes.tangent&&(!!b.normalMap||b.anisotropy>0),_0=!!m.morphAttributes.position,t0=!!m.morphAttributes.normal,MJ=!!m.morphAttributes.color,EJ=U9;if(b.toneMapped){if(x===null||x.isXRRenderTarget===!0)EJ=P.toneMapping}let GJ=m.morphAttributes.position||m.morphAttributes.normal||m.morphAttributes.color,wJ=GJ!==void 0?GJ.length:0,C0=b0.get(b),bJ=_.state.lights;if(U0===!0){if(z0===!0||L!==d){let qJ=L===d&&b.id===K0;l.setState(b,L,qJ)}}let WJ=!1,p9=!1;if(b.version===C0.__version){if(C0.needsLights&&C0.lightsStateVersion!==bJ.state.version)WJ=!0;else if(g.isBatchedMesh&&C0.batching===!1)WJ=!0;else if(!g.isBatchedMesh&&C0.batching===!0)WJ=!0;else if(g.isBatchedMesh&&C0.batchingColor===!0&&g._colorsTexture===null)WJ=!0;else if(g.isBatchedMesh&&C0.batchingColor===!1&&g._colorsTexture!==null)WJ=!0;else if(g.isInstancedMesh&&C0.instancing===!1)WJ=!0;else if(!g.isInstancedMesh&&C0.instancing===!0)WJ=!0;else if(g.isSkinnedMesh&&C0.skinning===!1)WJ=!0;else if(!g.isSkinnedMesh&&C0.skinning===!0)WJ=!0;else if(g.isInstancedMesh&&C0.instancingColor===!0&&g.instanceColor===null)WJ=!0;else if(g.isInstancedMesh&&C0.instancingColor===!1&&g.instanceColor!==null)WJ=!0;else if(g.isInstancedMesh&&C0.instancingMorph===!0&&g.morphTexture===null)WJ=!0;else if(g.isInstancedMesh&&C0.instancingMorph===!1&&g.morphTexture!==null)WJ=!0;else if(C0.envMap!==P0)WJ=!0;else if(b.fog===!0&&C0.fog!==q0)WJ=!0;else if(C0.numClippingPlanes!==void 0&&(C0.numClippingPlanes!==l.numPlanes||C0.numIntersection!==l.numIntersection))WJ=!0;else if(C0.vertexAlphas!==l0)WJ=!0;else if(C0.vertexTangents!==r0)WJ=!0;else if(C0.morphTargets!==_0)WJ=!0;else if(C0.morphNormals!==t0)WJ=!0;else if(C0.morphColors!==MJ)WJ=!0;else if(C0.morphTargetsCount!==wJ)WJ=!0;else if(C0.numLightProbeGrids!==KZ(_.state.lightProbeGridArray))WJ=!0;else if(C0.outputColorSpace!==N0||C0.toneMapping!==EJ)p9=!0}else WJ=!0,C0.__version=b.version;let TJ=C0.currentProgram;if(WJ===!0||p9===!0){if(TJ=p9===!0?eW(b,y,g,N0,EJ):v8(b,y,g),S&&b.isNodeMaterial)S.onUpdateProgram(b,TJ,C0)}let F7=!1,_9=!1,m9=!1,ZJ=TJ.getUniforms(),CJ=C0.uniforms;if(D0.useProgram(TJ.program))F7=!0,_9=!0,m9=!0;if(b.id!==K0)K0=b.id,_9=!0;if(F7||d!==L){if(D0.buffers.depth.getReversed()&&L.reversedDepth!==!0)L._reversedDepth=!0,L.updateProjectionMatrix();ZJ.setValue(v,"projectionMatrix",L.projectionMatrix),ZJ.setValue(v,"viewMatrix",L.matrixWorldInverse);let AJ=ZJ.map.cameraPosition;if(AJ!==void 0)AJ.setValue(v,h0.setFromMatrixPosition(L.matrixWorld));if(OJ.logarithmicDepthBuffer)ZJ.setValue(v,"logDepthBufFC",2/(Math.log(L.far+1)/Math.LN2));if(b.isMeshPhongMaterial||b.isMeshToonMaterial||b.isMeshLambertMaterial||b.isMeshBasicMaterial||b.isMeshStandardMaterial||b.isShaderMaterial)ZJ.setValue(v,"isOrthographic",L.isOrthographicCamera===!0);if(d!==L)d=L,_9=!0,m9=!0}if(C0.needsLights){if(bJ.state.sunShadowMap.length>0)ZJ.setValue(v,"sunShadowMap",bJ.state.sunShadowMap,p0);if(bJ.state.directionalShadowMap.length>0)ZJ.setValue(v,"directionalShadowMap",bJ.state.directionalShadowMap,p0);if(bJ.state.spotShadowMap.length>0)ZJ.setValue(v,"spotShadowMap",bJ.state.spotShadowMap,p0);if(bJ.state.pointShadowMap.length>0)ZJ.setValue(v,"pointShadowMap",bJ.state.pointShadowMap,p0)}if(g.isSkinnedMesh){ZJ.setOptional(v,g,"bindMatrix"),ZJ.setOptional(v,g,"bindMatrixInverse");let qJ=g.skeleton;if(qJ){if(qJ.boneTexture===null)qJ.computeBoneTexture();ZJ.setValue(v,"boneTexture",qJ.boneTexture,p0)}}if(g.isBatchedMesh){if(ZJ.setOptional(v,g,"batchingTexture"),ZJ.setValue(v,"batchingTexture",g._matricesTexture,p0),ZJ.setOptional(v,g,"batchingIdTexture"),ZJ.setValue(v,"batchingIdTexture",g._indirectTexture,p0),ZJ.setOptional(v,g,"batchingColorTexture"),g._colorsTexture!==null)ZJ.setValue(v,"batchingColorTexture",g._colorsTexture,p0)}let tJ=m.morphAttributes;if(tJ.position!==void 0||tJ.normal!==void 0||tJ.color!==void 0)T.update(g,m,TJ);if(_9||C0.receiveShadow!==g.receiveShadow)C0.receiveShadow=g.receiveShadow,ZJ.setValue(v,"receiveShadow",g.receiveShadow);if((b.isMeshStandardMaterial||b.isMeshLambertMaterial||b.isMeshPhongMaterial)&&b.envMap===null&&y.environment!==null)CJ.envMapIntensity.value=y.environmentIntensity;if(CJ.dfgLUT!==void 0)CJ.dfgLUT.value=J5();if(_9){if(ZJ.setValue(v,"toneMappingExposure",P.toneMappingExposure),C0.needsLights)QH(CJ,m9);if(q0&&b.fog===!0)e.refreshFogUniforms(CJ,q0);if(e.refreshMaterialUniforms(CJ,b,v0,y0,_.state.transmissionRenderTarget[L.id]),C0.needsLights&&C0.numLightProbeGrids>0){let qJ=B,AJ=0;for(let D9 of _.state.lightProbeGridArray){if(D9.texture===null)continue;qJ.textures[AJ]=D9.texture,qJ.min[AJ]=D9.boundingBox.min,qJ.max[AJ]=D9.boundingBox.max,qJ.resolution[AJ]=D9.resolution,AJ++}for(let D9 in qJ)qJ[D9].length=AJ;CJ.probesSH.value=qJ.textures,CJ.probesMin.value=qJ.min,CJ.probesMax.value=qJ.max,CJ.probesResolution.value=qJ.resolution}N7.upload(v,WZ(C0),CJ,p0)}if(b.isShaderMaterial&&b.uniformsNeedUpdate===!0)N7.upload(v,WZ(C0),CJ,p0),b.uniformsNeedUpdate=!1;if(b.isSpriteMaterial)ZJ.setValue(v,"center",g.center);if(ZJ.setValue(v,"modelViewMatrix",g.modelViewMatrix),ZJ.setValue(v,"normalMatrix",g.normalMatrix),ZJ.setValue(v,"modelMatrix",g.matrixWorld),b.uniformsGroups!==void 0){let qJ=b.uniformsGroups;for(let AJ=0,D9=qJ.length;AJ<D9;AJ++){let XZ=qJ[AJ];F0.update(XZ,TJ),F0.bind(XZ,TJ)}}return TJ}function QH(L,y){L.ambientLightColor.needsUpdate=y,L.lightProbe.needsUpdate=y,L.sunLights.needsUpdate=y,L.sunLightShadows.needsUpdate=y,L.directionalLights.needsUpdate=y,L.directionalLightShadows.needsUpdate=y,L.pointLights.needsUpdate=y,L.pointLightShadows.needsUpdate=y,L.spotLights.needsUpdate=y,L.spotLightShadows.needsUpdate=y,L.rectAreaLights.needsUpdate=y,L.hemisphereLights.needsUpdate=y}function $H(L){return L.isMeshLambertMaterial||L.isMeshToonMaterial||L.isMeshPhongMaterial||L.isMeshStandardMaterial||L.isShadowMaterial||L.isShaderMaterial&&L.lights===!0}this.getActiveCubeFace=function(){return c},this.getActiveMipmapLevel=function(){return n},this.getRenderTarget=function(){return x},this.setRenderTargetTextures=function(L,y,m){let b=b0.get(L);if(b.__autoAllocateDepthBuffer=L.resolveDepthBuffer===!1,b.__autoAllocateDepthBuffer===!1)b.__useRenderToTexture=!1;b0.get(L.texture).__webglTexture=y,b0.get(L.depthTexture).__webglTexture=b.__autoAllocateDepthBuffer?void 0:m,b.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(L,y){let m=b0.get(L);m.__webglFramebuffer=y,m.__useDefaultFramebuffer=y===void 0},this.setRenderTarget=function(L,y=0,m=0){x=L,c=y,n=m;let b=null,g=!1,q0=!1;if(L){let N0=b0.get(L);if(N0.__useDefaultFramebuffer!==void 0){D0.bindFramebuffer(v.FRAMEBUFFER,N0.__webglFramebuffer),r.copy(L.viewport),Q0.copy(L.scissor),B0=L.scissorTest,D0.viewport(r),D0.scissor(Q0),D0.setScissorTest(B0),K0=-1;return}else if(N0.__webglFramebuffer===void 0)p0.setupRenderTarget(L);else if(N0.__hasExternalTextures)p0.rebindTextures(L,b0.get(L.texture).__webglTexture,b0.get(L.depthTexture).__webglTexture);else if(L.depthBuffer){let l0=L.depthTexture;if(N0.__boundDepthTexture!==l0){if(l0!==null&&b0.has(l0)&&(L.width!==l0.image.width||L.height!==l0.image.height))throw Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");p0.setupDepthRenderbuffer(L)}}let k0=L.texture;if(k0.isData3DTexture||k0.isDataArrayTexture||k0.isCompressedArrayTexture)q0=!0;let P0=b0.get(L).__webglFramebuffer;if(L.isWebGLCubeRenderTarget){if(Array.isArray(P0[y]))b=P0[y][m];else b=P0[y];g=!0}else if(L.samples>0&&p0.useMultisampledRTT(L)===!1)b=b0.get(L).__webglMultisampledFramebuffer;else if(Array.isArray(P0))b=P0[m];else b=P0;r.copy(L.viewport),Q0.copy(L.scissor),B0=L.scissorTest}else r.copy(c0).multiplyScalar(v0).floor(),Q0.copy(x0).multiplyScalar(v0).floor(),B0=QJ;if(m!==0)b=p;if(D0.bindFramebuffer(v.FRAMEBUFFER,b))D0.drawBuffers(L,b);if(D0.viewport(r),D0.scissor(Q0),D0.setScissorTest(B0),g){let N0=b0.get(L.texture);v.framebufferTexture2D(v.FRAMEBUFFER,v.COLOR_ATTACHMENT0,v.TEXTURE_CUBE_MAP_POSITIVE_X+y,N0.__webglTexture,m)}else if(q0){let N0=y;for(let k0=0;k0<L.textures.length;k0++){let P0=b0.get(L.textures[k0]);v.framebufferTextureLayer(v.FRAMEBUFFER,v.COLOR_ATTACHMENT0+k0,P0.__webglTexture,m,N0)}}else if(L!==null&&m!==0){let N0=b0.get(L.texture);v.framebufferTexture2D(v.FRAMEBUFFER,v.COLOR_ATTACHMENT0,v.TEXTURE_2D,N0.__webglTexture,m)}K0=-1};function YZ(L){let y=b0.get(L);if(y.__readFormat!==L.format||y.__readType!==L.type)y.__readFormat=L.format,y.__readType=L.type,y.__formatReadable=OJ.textureFormatReadable(L.format),y.__typeReadable=OJ.textureTypeReadable(L.type);return y}if(this.readRenderTargetPixels=function(L,y,m,b,g,q0,A0,N0=0){if(!(L&&L.isWebGLRenderTarget)){g0("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let k0=b0.get(L).__webglFramebuffer;if(L.isWebGLCubeRenderTarget&&A0!==void 0){if(k0=k0[A0],Array.isArray(k0))k0=k0[0]}if(k0){D0.bindFramebuffer(v.FRAMEBUFFER,k0);try{let P0=L.textures[N0],l0=P0.format,r0=P0.type;if(L.textures.length>1)v.readBuffer(v.COLOR_ATTACHMENT0+N0);let _0=YZ(P0);if(_0.__formatReadable===!1){g0("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(_0.__typeReadable===!1){g0("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}if(y>=0&&y<=L.width-b&&(m>=0&&m<=L.height-g))v.readPixels(y,m,b,g,Z0.convert(l0),Z0.convert(r0),q0)}finally{let P0=x!==null?b0.get(x).__webglFramebuffer:null;D0.bindFramebuffer(v.FRAMEBUFFER,P0)}}},this.readRenderTargetPixelsAsync=async function(L,y,m,b,g,q0,A0,N0=0){if(!(L&&L.isWebGLRenderTarget))throw Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let k0=b0.get(L).__webglFramebuffer;if(L.isWebGLCubeRenderTarget&&A0!==void 0){if(k0=k0[A0],Array.isArray(k0))k0=k0[0]}if(k0)if(y>=0&&y<=L.width-b&&(m>=0&&m<=L.height-g)){D0.bindFramebuffer(v.FRAMEBUFFER,k0);let P0=L.textures[N0],l0=P0.format,r0=P0.type;if(L.textures.length>1)v.readBuffer(v.COLOR_ATTACHMENT0+N0);let _0=YZ(P0);if(_0.__formatReadable===!1)throw Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(_0.__typeReadable===!1)throw Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let t0=v.createBuffer();v.bindBuffer(v.PIXEL_PACK_BUFFER,t0),v.bufferData(v.PIXEL_PACK_BUFFER,q0.byteLength,v.STREAM_READ),v.readPixels(y,m,b,g,Z0.convert(l0),Z0.convert(r0),0),v.bindBuffer(v.PIXEL_PACK_BUFFER,null);let MJ=x!==null?b0.get(x).__webglFramebuffer:null;D0.bindFramebuffer(v.FRAMEBUFFER,MJ);let EJ=v.fenceSync(v.SYNC_GPU_COMMANDS_COMPLETE,0);return v.flush(),await pK(v,EJ,4),v.bindBuffer(v.PIXEL_PACK_BUFFER,t0),v.getBufferSubData(v.PIXEL_PACK_BUFFER,0,q0),v.bindBuffer(v.PIXEL_PACK_BUFFER,null),v.deleteBuffer(t0),v.deleteSync(EJ),q0}else throw Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(L,y=null,m=0){let b=Math.pow(2,-m),g=Math.floor(L.image.width*b),q0=Math.floor(L.image.height*b),A0=y!==null?y.x:0,N0=y!==null?y.y:0;p0.setTexture2D(L,0),v.copyTexSubImage2D(v.TEXTURE_2D,m,0,0,A0,N0,g,q0),D0.unbindTexture()},this.copyTextureToTexture=function(L,y,m=null,b=null,g=0,q0=0){let A0,N0,k0,P0,l0,r0,_0,t0,MJ,EJ=L.isCompressedTexture?L.mipmaps[q0]:L.image;if(m!==null)A0=m.max.x-m.min.x,N0=m.max.y-m.min.y,k0=m.isBox3?m.max.z-m.min.z:1,P0=m.min.x,l0=m.min.y,r0=m.isBox3?m.min.z:0;else{let ZJ=Math.pow(2,-g);if(A0=Math.floor(EJ.width*ZJ),N0=Math.floor(EJ.height*ZJ),L.isDataArrayTexture)k0=EJ.depth;else if(L.isData3DTexture)k0=Math.floor(EJ.depth*ZJ);else k0=1;P0=0,l0=0,r0=0}if(b!==null)_0=b.x,t0=b.y,MJ=b.z;else _0=0,t0=0,MJ=0;let GJ=Z0.convert(y.format),wJ=Z0.convert(y.type),C0;if(y.isData3DTexture)p0.setTexture3D(y,0),C0=v.TEXTURE_3D;else if(y.isDataArrayTexture||y.isCompressedArrayTexture)p0.setTexture2DArray(y,0),C0=v.TEXTURE_2D_ARRAY;else p0.setTexture2D(y,0),C0=v.TEXTURE_2D;D0.activeTexture(v.TEXTURE0),D0.pixelStorei(v.UNPACK_FLIP_Y_WEBGL,y.flipY),D0.pixelStorei(v.UNPACK_PREMULTIPLY_ALPHA_WEBGL,y.premultiplyAlpha),D0.pixelStorei(v.UNPACK_ALIGNMENT,y.unpackAlignment);let bJ=D0.getParameter(v.UNPACK_ROW_LENGTH),WJ=D0.getParameter(v.UNPACK_IMAGE_HEIGHT),p9=D0.getParameter(v.UNPACK_SKIP_PIXELS),TJ=D0.getParameter(v.UNPACK_SKIP_ROWS),F7=D0.getParameter(v.UNPACK_SKIP_IMAGES);D0.pixelStorei(v.UNPACK_ROW_LENGTH,EJ.width),D0.pixelStorei(v.UNPACK_IMAGE_HEIGHT,EJ.height),D0.pixelStorei(v.UNPACK_SKIP_PIXELS,P0),D0.pixelStorei(v.UNPACK_SKIP_ROWS,l0),D0.pixelStorei(v.UNPACK_SKIP_IMAGES,r0);let _9=L.isDataArrayTexture||L.isData3DTexture,m9=y.isDataArrayTexture||y.isData3DTexture;if(L.isDepthTexture){let ZJ=b0.get(L),CJ=b0.get(y),tJ=b0.get(ZJ.__renderTarget),qJ=b0.get(CJ.__renderTarget);D0.bindFramebuffer(v.READ_FRAMEBUFFER,tJ.__webglFramebuffer),D0.bindFramebuffer(v.DRAW_FRAMEBUFFER,qJ.__webglFramebuffer);for(let AJ=0;AJ<k0;AJ++){if(_9)v.framebufferTextureLayer(v.READ_FRAMEBUFFER,v.COLOR_ATTACHMENT0,b0.get(L).__webglTexture,g,r0+AJ),v.framebufferTextureLayer(v.DRAW_FRAMEBUFFER,v.COLOR_ATTACHMENT0,b0.get(y).__webglTexture,q0,MJ+AJ);v.blitFramebuffer(P0,l0,P0+A0,l0+N0,_0,t0,_0+A0,t0+N0,v.DEPTH_BUFFER_BIT,v.NEAREST)}D0.bindFramebuffer(v.READ_FRAMEBUFFER,null),D0.bindFramebuffer(v.DRAW_FRAMEBUFFER,null)}else if(g!==0||L.isRenderTargetTexture||b0.has(L)){let ZJ=b0.get(L),CJ=b0.get(y);D0.bindFramebuffer(v.READ_FRAMEBUFFER,a),D0.bindFramebuffer(v.DRAW_FRAMEBUFFER,w);for(let tJ=0;tJ<k0;tJ++){if(_9)v.framebufferTextureLayer(v.READ_FRAMEBUFFER,v.COLOR_ATTACHMENT0,ZJ.__webglTexture,g,r0+tJ);else v.framebufferTexture2D(v.READ_FRAMEBUFFER,v.COLOR_ATTACHMENT0,v.TEXTURE_2D,ZJ.__webglTexture,g);if(m9)v.framebufferTextureLayer(v.DRAW_FRAMEBUFFER,v.COLOR_ATTACHMENT0,CJ.__webglTexture,q0,MJ+tJ);else v.framebufferTexture2D(v.DRAW_FRAMEBUFFER,v.COLOR_ATTACHMENT0,v.TEXTURE_2D,CJ.__webglTexture,q0);if(g!==0)v.blitFramebuffer(P0,l0,P0+A0,l0+N0,_0,t0,_0+A0,t0+N0,v.COLOR_BUFFER_BIT,v.NEAREST);else if(m9)v.copyTexSubImage3D(C0,q0,_0,t0,MJ+tJ,P0,l0,A0,N0);else v.copyTexSubImage2D(C0,q0,_0,t0,P0,l0,A0,N0)}D0.bindFramebuffer(v.READ_FRAMEBUFFER,null),D0.bindFramebuffer(v.DRAW_FRAMEBUFFER,null)}else if(m9)if(L.isDataTexture||L.isData3DTexture)v.texSubImage3D(C0,q0,_0,t0,MJ,A0,N0,k0,GJ,wJ,EJ.data);else if(y.isCompressedArrayTexture)v.compressedTexSubImage3D(C0,q0,_0,t0,MJ,A0,N0,k0,GJ,EJ.data);else v.texSubImage3D(C0,q0,_0,t0,MJ,A0,N0,k0,GJ,wJ,EJ);else if(L.isDataTexture)v.texSubImage2D(v.TEXTURE_2D,q0,_0,t0,A0,N0,GJ,wJ,EJ.data);else if(L.isCompressedTexture)v.compressedTexSubImage2D(v.TEXTURE_2D,q0,_0,t0,EJ.width,EJ.height,GJ,EJ.data);else v.texSubImage2D(v.TEXTURE_2D,q0,_0,t0,A0,N0,GJ,wJ,EJ);if(D0.pixelStorei(v.UNPACK_ROW_LENGTH,bJ),D0.pixelStorei(v.UNPACK_IMAGE_HEIGHT,WJ),D0.pixelStorei(v.UNPACK_SKIP_PIXELS,p9),D0.pixelStorei(v.UNPACK_SKIP_ROWS,TJ),D0.pixelStorei(v.UNPACK_SKIP_IMAGES,F7),q0===0&&y.generateMipmaps===!0&&y.mipmapsAutoUpdate===!0)v.generateMipmap(C0);D0.unbindTexture()},this.initRenderTarget=function(L){if(b0.get(L).__webglFramebuffer===void 0)p0.setupRenderTarget(L)},this.initTexture=function(L){if(L.isCubeTexture)p0.setTextureCube(L,0);else if(L.isData3DTexture)p0.setTexture3D(L,0);else if(L.isDataArrayTexture||L.isCompressedArrayTexture)p0.setTexture2DArray(L,0);else p0.setTexture2D(L,0);D0.unbindTexture()},this.resetState=function(){c=0,n=0,x=null,D0.reset(),H0.reset()},typeof __THREE_DEVTOOLS__<"u")__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return X$}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(J){this._outputColorSpace=J;let Q=this.getContext();Q.drawingBufferColorSpace=e0._getDrawingBufferColorSpace(J),Q.unpackColorSpace=e0._getUnpackColorSpace()}}var $5="#97483b",t$=(J)=>{let Q=J>>>0;return()=>{Q=Q+1831565813|0;let $=Math.imul(Q^Q>>>15,1|Q);return $=$+Math.imul($^$>>>7,61|$)^$,(($^$>>>14)>>>0)/4294967296}};function aW(J,Q,$,{repeat:Z=!1,srgb:K=!0}={}){let W=document.createElement("canvas");W.width=J,W.height=Q,$(W.getContext("2d"),J,Q);let H=new G6(W);if(K)H.colorSpace=Q6;if(H.anisotropy=8,Z)H.wrapS=H.wrapT=n7;return H}function r$(J,Q,{jointPx:$=5,size:Z=256,mottle:K=0.05,seed:W=1}={}){return aW(Z,Z,(H,Y,X)=>{H.fillStyle=Q,H.fillRect(0,0,Y,X),H.fillStyle=J,H.fillRect($/2,$/2,Y-$,X-$);let U=t$(W);for(let N=0;N<900;N++)H.fillStyle=U()<0.5?`rgba(0,0,0,${U()*K})`:`rgba(255,255,255,${U()*K})`,H.fillRect(U()*Y,U()*X,2+U()*14,2+U()*14)},{repeat:!0})}var iW='"Noto Serif CJK SC", "Songti SC", "SimSun", serif',Z5='"Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif';function K5(J,{color:Q="#fff",weight:$=900,school:Z=!1,serif:K=!0,vertical:W=!1,px:H=160,gap:Y=0.12,stroke:X=null,strokeW:U=0.05}={}){let N=[...J],E=H*(1+Y),G=H*0.12,D=W?H+G*2:E*N.length-H*Y+G*2,R=W?E*N.length-H*Y+G*2:H+G*2;return{tex:aW(Math.ceil(D),Math.ceil(R),(F)=>{F.font=`${$} ${H}px ${Z?"SchoolBrush, "+iW:K?iW:Z5}`,F.textAlign="center",F.textBaseline="middle",N.forEach((q,z)=>{let B=W?D/2:G+H/2+z*E,V=W?G+H/2+z*E:R/2;if(X)F.lineWidth=H*U,F.strokeStyle=X,F.lineJoin="round",F.strokeText(q,B,V);F.fillStyle=Q,F.fillText(q,B,V)})}),aspect:D/R}}function wF(J,Q,$={},Z={}){let{tex:K,aspect:W}=K5(J,Z),H=new hJ({map:K,alphaTest:0.5,transparent:!1,side:uJ,roughness:0.5,...$}),Y=new xJ(new W8(Q*W,Q),H);return Y.castShadow=!0,Y.customDepthMaterial=new Y7({depthPacking:J$,map:K,alphaTest:0.5}),Y}function TF(J,Q,$,Z,K){let W=new K9(J,Q,$),H=W.attributes.uv,Y=[[$,Q],[$,Q],[J,$],[J,$],[J,Q],[J,Q]];for(let X=0;X<6;X++)for(let U=0;U<4;U++){let N=X*4+U;H.setXY(N,H.getX(N)*Y[X][0]/Z,H.getY(N)*Y[X][1]/K)}return W}function SF(J,Q,$=1,Z=1){let K=new K7(J.map(([U,N])=>new Y0(U,N))),W=new W7(K,{depth:Q,bevelEnabled:!1}),H=W.attributes.uv,Y=W.attributes.position,X=W.attributes.normal;for(let U=0;U<H.count;U++){let N=Math.abs(X.getZ(U)),E=Math.abs(X.getX(U));if(N>0.5)H.setXY(U,Y.getX(U)/$,Y.getY(U)/Z);else if(E>0.5)H.setXY(U,Y.getZ(U)/$,Y.getY(U)/Z);else H.setXY(U,Y.getX(U)/$,Y.getZ(U)/Z)}return W}class W5{constructor(){this.items=new Map}box(J,Q,$,Z,K,W,H,Y=null,X=0,U=0){let N=new JJ().compose(new j(Q,$,Z),new yJ().setFromEuler(new dJ(0,X,U)),new j(K,W,H));if(Y)N.premultiply(Y);if(!this.items.has(J))this.items.set(J,[]);this.items.get(J).push(N)}build({cast:J=!0,receive:Q=!0}={}){let $=new Y9,Z=new K9(1,1,1);for(let[K,W]of this.items){let H=new K8(Z,K,W.length);W.forEach((Y,X)=>H.setMatrixAt(X,Y)),H.castShadow=J&&!K.userData.noCast,H.receiveShadow=Q,H.frustumCulled=!1,$.add(H)}return $}}var oW=40,q9=["redTile","brick","brickFlat","cream","creamDark","salmon","kerb"],H5=[["creamDark",["cream"]],["salmon",["cream"]],["louver",q9],["glass",q9],["frosted",q9],["white",["glass","frosted",...q9]],["frameRed",["glass","frosted","white",...q9]],["dark",["glass","frosted","white","frameRed",...q9]],["steel",["glass","frosted",...q9]],["chrome",["glass","frosted",...q9]],["gold",["glass","frosted",...q9]],["lantern",["glass","frosted",...q9]]],Y5=new Set(["BoxGeometry","PlaneGeometry","CircleGeometry","ExtrudeGeometry","ShapeGeometry","BufferGeometry"]);function jF(J){J.updateMatrixWorld(!0);let Q=new JJ,$=new JJ,Z=new j,K=new Z9,W=new j,H=(U,N,E)=>{let G=E.elements,D=N.boundingBox.getSize(W),R=D.x*Z.set(G[0],G[1],G[2]).length(),k=D.y*Z.set(G[4],G[5],G[6]).length(),F=D.z*Z.set(G[8],G[9],G[10]).length();K.copy(N.boundingBox).applyMatrix4(E);let q=Math.max(R*k,k*F,R*F),z=Math.min(R,k,F),B=(K.max.x-K.min.x)*(K.max.z-K.min.z);if(U.area.push(q),U.all+=q,K.max.y<0.35&&z<0.4&&B>=1)U.ground+=q,U.top.push([K.max.y,q])},Y=[];J.traverse((U)=>{if(!U.isMesh||!Y5.has(U.geometry.type)||Array.isArray(U.material))return;let{material:N,geometry:E}=U;if(!E.boundingBox)E.computeBoundingBox();let G={area:[],top:[],ground:0,all:0};if(U.isInstancedMesh){let k=Math.max(1,Math.floor(U.count/64));for(let F=0;F<U.count;F+=k)U.getMatrixAt(F,Q),H(G,E,$.multiplyMatrices(U.matrixWorld,Q))}else H(G,E,U.matrixWorld);let D=U;while(D.parent&&D.parent!==J)D=D.parent;let R={mesh:U,role:N.name||(N.userData.noCast?"glass":""),grp:D.id,pri:N.userData.pin,fixed:N.userData.pin!==void 0};if(R.pri===void 0)if(G.area.sort((k,F)=>k-F),G.ground*2>=G.all){G.top.sort((q,z)=>q[0]-z[0]);let k=0,F=G.top[0][0];for(let[q,z]of G.top)if(k+=z,F=q,k>=G.ground/2)break;R.pri=Math.max(0,Math.min(14,Math.round((F+0.08)*100))),R.fixed=!0}else R.pri=Math.max(15,Math.min(oW,Math.round(27-Math.log2(Math.max(G.area[G.area.length>>1],0.001)))));Y.push(R)});for(let U=0;U<4;U++){let N=!1;for(let[E,G]of H5){let D=new Set(G),R=new Map;for(let k of Y)if(D.has(k.role))R.set(k.grp,Math.max(R.get(k.grp)??0,k.pri));for(let k of Y){if(k.role!==E||k.fixed||!R.has(k.grp))continue;let F=Math.min(oW,R.get(k.grp)+1);if(k.pri<F)k.pri=F,N=!0}}if(!N)break}let X=new Map;for(let U of Y){let N=U.mesh.material,E=X.get(N);if(!E)X.set(N,E=new Map);let G=E.get(U.pri);if(!G){if(G=N.clone(),G.onBeforeCompile=N.onBeforeCompile,N.defines)G.defines={...N.defines};G.userData.root=N.uuid,G.userData.prio=U.pri,G.polygonOffset=U.pri>0,G.polygonOffsetFactor=0,G.polygonOffsetUnits=-2*U.pri,E.set(U.pri,G)}U.mesh.material=G}}function yF(J,Q,$,Z){return J.userData.tod={day:Q,dusk:$,night:Z},J.onBeforeCompile=X5,J}function X5(J){J.fragmentShader=J.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	totalEmissiveRadiance *= vColor.rgb;
#endif`)}var gJ=(J,Q={})=>new hJ({color:J,roughness:0.85,metalness:0,...Q});function vF(){let J=r$("#a5382f","#e9d9cf",{jointPx:4,seed:3}),Q=r$("#9a4a3c","#b98778",{jointPx:5,size:128,seed:5}),$=r$("#b9b2aa","#8f8880",{jointPx:3,seed:9,mottle:0.09}),Z=new hJ({color:7308436,roughness:0.1,metalness:0.85,envMapIntensity:1.9});Z.userData.noCast=!0;let K={redTile:new hJ({map:J,roughness:0.55,metalness:0.02}),brick:new hJ({map:Q,roughness:0.8}),brickFlat:gJ($5),cream:gJ(15328214),creamDark:gJ(13880509),white:gJ(15987178,{roughness:0.7}),salmon:gJ(14256239),frameRed:gJ(10239788,{roughness:0.7}),glass:Z,frosted:new hJ({color:12175311,roughness:0.35,metalness:0.2}),dark:gJ(2764595),louver:gJ(12894904),steel:new hJ({color:15133422,roughness:0.3,metalness:0.92,envMapIntensity:2.2,side:uJ}),chrome:new hJ({color:14080734,roughness:0.35,metalness:0.8,envMapIntensity:2}),paving:new hJ({map:$,roughness:0.9}),asphalt:gJ(7302764,{roughness:0.95}),kerb:gJ(12433325),soil:gJ(5061419),grass:gJ(5208622,{roughness:1}),trunk:gJ(5982778,{roughness:1}),lantern:new hJ({color:13834011,roughness:0.5,emissive:5899782}),gold:new hJ({color:15319642,roughness:0.3,metalness:0.85})};for(let[W,H]of Object.entries(K))H.name=W;return K}function rW(J=2){let Q=new H7(1,J),$=Q.attributes.position,Z=new j;for(let K=0;K<$.count;K++){Z.fromBufferAttribute($,K);let W=Math.sin(Z.x*5.1+Z.y*3.7)*Math.cos(Z.z*4.3-Z.x*2.9)*0.16+Math.sin(Z.y*11.3+Z.z*9.1+Z.x*7.7)*0.07;Z.multiplyScalar(1+W),$.setXYZ(K,Z.x,Z.y,Z.z)}return Q.computeVertexNormals(),Q}function U5(J,Q,$,Z,K,W,H,Y=0,X=!0,U=!1){let N=Q()*Math.PI*2;for(let E=0;E<H;E++){let G=N+E*2.4,D=E?(0.39+Q()*0.2)*W:0,R=E?(Q()-0.48)*0.48*W:0.06*W,k=W*(E?0.44+Q()*0.17:0.75);J.push({x:$+Math.cos(G)*D,y:Z+R,z:K+Math.sin(G)*D,sx:k,sy:k*(0.7+Q()*0.16),sz:k*(0.9+Q()*0.2),h:0.27+Y+(Q()-0.5)*0.04,s:0.5+Q()*0.15,l:(0.21+Q()*0.07)*(0.81+0.48*R/W),cast:X,lite:U})}}function bF(J,Q,$=[]){let Z=new Y9;Z.name="plants";let K=t$(4242),W=[],H=[],Y=new j(0,1,0),X=new $7(0.55,1,1,8);for(let k of Q){let F=k.r,q=k.h-F*0.62,z=k.cx||0,B=k.cz||0,V=new j(k.x+z*0.8,q,k.z+B*0.8),_=new j(k.x,0,k.z),C=(P,f,S)=>{let p=f.clone().sub(P),a=p.length();H.push({m:new JJ().compose(P.clone().addScaledVector(p,0.5),new yJ().setFromUnitVectors(Y,p.normalize()),new j(S,a,S)),cast:k.cast!==!1,lite:!!k.lite})},O=0.16+k.h*0.014;C(_,V,O);let I=_.clone().lerp(V,0.55);for(let P=0;P<3;P++){let f=K()*Math.PI*2;C(I,new j(V.x+Math.cos(f)*F*0.55,q+F*0.1,V.z+Math.sin(f)*F*0.55),O*0.5)}U5(W,K,k.x+z,q,k.z+B,F,k.lite?8:16,k.hue,k.cast!==!1,!!k.lite)}for(let k of $)W.push({x:k.x,y:k.r*0.85,z:k.z,sx:k.r,sy:k.r*0.95,sz:k.r,h:0.26+(K()-0.5)*0.03,s:0.6,l:0.24+K()*0.05,cast:!0});for(let k of[!0,!1]){let F=H.filter((z)=>z.cast===k);if(!F.length)continue;let q=new K8(X,J.trunk,F.length);F.forEach((z,B)=>q.setMatrixAt(B,z.m)),q.castShadow=k,q.receiveShadow=!0,q.frustumCulled=!1,Z.add(q)}let U=[rW(2),rW(1)],N=new hJ({roughness:0.95,flatShading:!0}),E=new JJ,G=new yJ,D=new dJ,R=new o0;for(let[k,F]of[[!0,!1],[!1,!1],[!0,!0]]){let q=W.filter((B)=>B.cast===k&&!!B.lite===F);if(!q.length)continue;let z=new K8(U[F?1:0],N,q.length);q.forEach((B,V)=>{D.set(K()*6.28,K()*6.28,K()*6.28),G.setFromEuler(D),E.compose(new j(B.x,B.y,B.z),G,new j(B.sx,B.sy,B.sz)),z.setMatrixAt(V,E),z.setColorAt(V,R.setHSL(B.h,B.s,B.l))}),z.castShadow=k,z.receiveShadow=!0,z.frustumCulled=!1,Z.add(z)}return Z}function xF(J,Q,$,Z=1,K=1.2){let W=new xJ(new K9(Math.abs(Q-J),Z,K,Math.max(2,Math.round(Math.abs(Q-J))),1,2),gJ(3959845,{roughness:1,flatShading:!0})),H=W.geometry.attributes.position;for(let Y=0;Y<H.count;Y++)if(H.getY(Y)>0)H.setY(Y,H.getY(Y)+Math.sin(H.getX(Y)*3.1+H.getZ(Y)*5)*0.05);return W.geometry.computeVertexNormals(),W.position.set((J+Q)/2,Z/2,$),W.castShadow=W.receiveShadow=!0,W}
export{G5 as i,nZ as j,pJ as k,uJ as l,YQ as m,FQ as n,j9 as o,i7 as p,y9 as q,B9 as r,z9 as s,SK as t,Q6 as u,Y0 as v,yJ as w,j as x,m0 as y,JJ as z,dJ as A,Y9 as B,o0 as C,uK as D,sJ as E,Z9 as F,X9 as G,HJ as H,h9 as I,vJ as J,F$ as K,xJ as L,Y6 as M,l7 as N,K8 as O,D$ as P,cK as Q,K9 as R,O$ as S,$7 as T,k$ as U,d7 as V,K7 as W,W7 as X,H7 as Y,I$ as Z,W8 as _,A$ as $,_$ as aa,A9 as ba,hJ as ca,JW as da,nJ as ea,$W as fa,ZW as ga,KW as ha,HW as ia,I6 as ja,Q5 as ka,$5 as la,t$ as ma,aW as na,r$ as oa,wF as pa,TF as qa,SF as ra,W5 as sa,jF as ta,yF as ua,X5 as va,gJ as wa,vF as xa,U5 as ya,bF as za,xF as Aa};
