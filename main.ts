import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { crc32, deflateSync } from 'node:zlib'

// Scan-convert at triple resolution. Coordinates describe the final print.
const S=3, N=1024*S, canvas=new Uint32Array(N*N)
type Point=[number,number]
type Paint=string | ((x:number,y:number)=>number)
const rgb=(s:string)=>parseInt(s,16)
function fade(a:string,b:string,y0:number,y1:number):Paint {
  const c=rgb(a), d=rgb(b)
  return (_,y)=>{
    const t=Math.max(0,Math.min(1,(y-y0)/(y1-y0)))
    const channel=(i:number)=>Math.round(((c>>i)&255)*(1-t)+((d>>i)&255)*t)
    return channel(16)<<16|channel(8)<<8|channel(0)
  }
}
let transform=(x:number,y:number):Point=>[x,y]
function local(x:number,y:number,degrees:number,draw:()=>void,scale=1){
  const prev=transform, a=degrees*Math.PI/180,c=Math.cos(a)*scale,s=Math.sin(a)*scale
  transform=(u,v)=>prev(x+c*u-s*v,y+s*u+c*v)
  draw()
  transform=prev
}
function polygon(points:Point[],paint:Paint){
  const rows=new Map<number,number[]>()
  let [x,y]=points.at(-1)!
  for(const [u,v] of points){
    const end=Math.min(N,Math.ceil(Math.max(y,v)*S-.5))
    for(let j=Math.max(0,Math.ceil(Math.min(y,v)*S-.5));j<end;j++){
      const xx=x+((j+.5)/S-y)*(u-x)/(v-y)
      if(!rows.has(j))rows.set(j,[])
      rows.get(j)!.push(Math.max(0,Math.min(N,Math.ceil(xx*S-.5))))
    }
    x=u;y=v
  }
  const color=typeof paint==='string'?rgb(paint):0
  for(const [j,row] of rows){
    row.sort((a,b)=>a-b)
    for(let i=1;i<row.length;i+=2)
      canvas.fill(typeof paint==='function'?paint(0,j/S):color,j*N+row[i-1],j*N+row[i])
  }
}
function oval(x:number,y:number,w:number,h:number,p:Paint,angle=0){
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  const n=Math.max(20,Math.ceil(9*Math.sqrt(Math.max(w,h))))
  polygon(Array.from({length:n},(_,i)=>{
    const u=w*Math.cos(i*2*Math.PI/n),v=h*Math.sin(i*2*Math.PI/n)
    return transform(x+c*u-s*v,y+s*u+c*v)
  }),p)
}
// Absolute line and cubic segments
function path(p:Paint,data:string,width=0){
  const tokens=data.match(/[LC]|-?[\d.]+/g)!
  let i=0
  const point=()=>transform(+tokens[i++],+tokens[i++])
  const pts=[point()]
  while(i<tokens.length){
    if(tokens[i++]==='L'){pts.push(point());continue}
    const a=pts.at(-1)!,b=point(),c=point(),d=point()
    for(let k=1;k<=32;k++){
      const t=k/32,r=1-t
      const coord=(j:number)=>r**3*a[j]+3*t*r*r*b[j]+3*r*t*t*c[j]+t**3*d[j]
      pts.push([coord(0),coord(1)])
    }
  }
  if(!width)return polygon(pts,p)
  const radius=width/2
  for(let j=0;j<pts.length;j++){
    const [x,y]=pts[j]
    polygon(Array.from({length:16},(_,k)=>[x+radius*Math.cos(k*Math.PI/8),y+radius*Math.sin(k*Math.PI/8)]),p)
    if(!j)continue
    const [u,v]=pts[j-1],l=Math.hypot(x-u,y-v)||1,dx=(v-y)*radius/l,dy=(x-u)*radius/l
    polygon([[x+dx,y+dy],[u+dx,v+dy],[u-dx,v-dy],[x-dx,y-dy]],p)
  }
}
const ink='19182d',fur='292943',light='414463',white='fff9e6',cream='f3d6bc',pink='ff958a'
const dirt='513031',soil='754238',clay='cf4932'
// Sunlit plaster, skirting board and floorboards
path(fade('ffda94','f7b977',0,600),'0 0L1024 0L1024 640L0 640')
path('ffecb4','580 0L850 0L303 560L33 560')
path('ffecb4','910 0L1024 0L1024 187L661 560L362 560')
path('ffd499','0 557L1024 557L1024 630L0 630')
path('fff0bc','0 554L1024 554L1024 566L0 566')
path('efab73','0 574L1024 574L1024 580L0 580')
path(fade('f2aa70','ffe1a4',614,1024),'0 614L1024 614L1024 1024L0 1024')
for(const y of [672,780,941]){
  path('eeae76',`0 ${y}L1024 ${y}`,4)
  path('ffdb99',`0 ${y+4}L1024 ${y+4}`,3)
}
path('eeae76','153 780L45 941',4)
path('eeae76','819 941L867 1024',4)
oval(347,829,328,53,'df9164')
oval(764,841,242,59,'df9164')
oval(349,829,206,31,'b56a54')
// Tail and haunches
path(fur,'258 810C84 821 1 702 65 557C87 508 135 532 124 574C93 687 117 738 264 711')
path(light,'52 681C38 603 73 500 114 548C76 539 59 623 52 681')
path(ink,'103 736C158 770 200 753 241 740L245 809C191 813 134 782 103 736')
path(fade('383950',ink,510,830),'239 433C241 552 124 631 151 764C160 826 235 834 300 832L473 826C544 776 495 559 449 416')
path(light,'167 748C152 676 219 590 224 557C225 627 173 661 167 748')
oval(241,789,75,44,ink)
oval(229,802,63,34,cream)
oval(226,796,60,31,white)
path(cream,'196 824C192 815 195 803 201 799',5)
path(cream,'222 826C218 818 222 805 228 802',5)
// Starched shirt front
path(cream,'277 483C244 570 241 627 296 688L301 666C346 731 424 758 458 788C490 715 504 580 442 472')
path(white,'280 497C260 563 258 618 290 646L293 621C330 687 426 710 466 758C483 675 461 557 430 495')
path(fur,'261 588C245 641 271 747 286 804L378 806C377 753 376 691 358 654C346 686 287 651 261 588')
path(ink,'259 652C260 688 298 758 303 791L278 805C264 753 249 692 259 652')
path(cream,'281 760C267 786 245 790 254 823C263 855 372 854 385 829C396 804 375 771 372 757C344 769 317 746 281 760')
oval(319,805,65,33,white)
for(const x of [292,329])path(cream,`${x} 838C${x-4} 826 ${x-3} 813 ${x+4} 809`,6)
// Ears, face and cheek tufts
path(fur,'126 321C114 260 81 88 117 76C147 66 265 160 293 203L409 194C438 161 530 67 557 84C584 101 566 272 554 324')
path('c86573','146 257C139 220 114 111 135 110C152 109 230 183 239 201')
path(pink,'150 240L135 129C160 139 203 182 223 207')
path('c86573','449 202C482 163 535 105 544 117C556 133 545 228 535 267')
path(pink,'469 213C491 179 527 143 540 136L530 250')
path(fade('393a57','202036',160,486),'107 337C109 219 209 157 335 157C476 155 576 229 578 341L599 327L585 371L608 367C594 443 490 511 346 515C209 519 98 462 81 380L102 385L81 342')
path(light,'148 246C220 135 440 125 529 244C440 165 234 163 148 246')
path(cream,'140 395C191 326 274 380 310 305C333 253 351 254 374 307C410 386 503 317 555 401C531 462 438 510 344 510C256 510 166 460 140 395')
path(white,'139 395C186 319 276 374 308 298C334 237 352 247 376 300C410 375 505 314 556 398C510 465 428 485 344 486C249 486 183 454 139 395')
for(const side of [-1,1]){
  const x=344+side*106
  oval(x,352,30,13,'e97b79',side*-6)
  path(ink,`${x-53} 320C${x-23} 257 ${x+29} 258 ${x+53} 319C${x+16} 284 ${x-20} 288 ${x-53} 320`)
  oval(x-side*7,243,22,7,'71708b',side*13)
  for(let i=0;i<3;i++){
    const y=385+i*17
    path(ink,`${344+side*132} ${y}C${344+side*177} ${y-10} ${344+side*247} ${y-28+i*26} ${344+side*(side===1?274:302)} ${y-32+i*28}`,5)
  }
  for(const [dx,y] of [[69,381],[85,394],[65,404]])oval(344+side*dx,y,3,3,'bc806d')
}
path(ink,'344 354L344 375C329 400 303 395 291 377',9)
path(ink,'344 375C357 399 386 395 398 372',9)
path('843e48','319 344C317 329 370 329 369 344C368 351 351 366 344 366C336 366 320 352 319 344')
oval(340,341,14,5,pink)
path(cream,'324 426C337 431 354 431 366 424',6)
// A muddy swipe from the raised paw, just clear of the smile.
local(439,423,-24,()=>{
  path(soil,'-41 4C-33 -6 -22 -4 -19 -12C-14 -19 -4 -13 4 -16C18 -22 18 -13 27 -13C44 -14 42 4 29 6C21 7 22 15 10 13C-5 10 -14 19 -26 13L-12 6C-20 4 -29 9 -41 4')
  oval(13,-5,13,6,dirt,-8)
  oval(-7,20,6,4,soil)
  oval(33,13,4,4,dirt)
})
// Collar and brass bell
path('b52533','230 485C278 512 419 522 470 479L466 521C413 562 282 546 231 523')
path('ff4b39','229 481C293 510 406 514 471 479L469 505C402 540 291 529 230 513')
oval(360,552,34,36,'b56234')
oval(360,547,32,33,'ffb220')
oval(355,538,25,21,'ffdc50')
oval(346,532,9,5,white,-34)
oval(362,557,7,7,'72342c')
path('72342c','362 559L365 578',5)
// Raised paw
path(ink,'411 699C445 771 540 753 563 689L597 581L492 569C475 635 378 643 411 699')
path(fur,'406 685C440 750 531 727 550 677L586 575L497 561C480 623 388 634 406 685')
function beans(p:string){
  path(p,'-35 22C-37 6 -23 5 -17 -7C-9 -24 10 -24 18 -7C23 4 39 9 36 24C32 46 13 32 1 32C-13 32 -31 46 -35 22')
  for(const [x,y,a] of [[-45,-14,-26],[-17,-44,-11],[17,-44,10],[45,-14,26]])oval(x,y,13,17,p,a)
}
local(540,565,18,()=>{
  path(cream,'-64 7C-94 -44 -67 -60 -50 -56C-48 -87 -17 -92 0 -74C19 -93 49 -83 49 -55C89 -55 84 -9 64 11C61 94 -57 104 -64 7')
  oval(0,5,65,61,white)
  for(const [x,y] of [[-48,-22],[-19,-51],[19,-51],[48,-22]])oval(x,y,27,31,white)
  beans(pink)
  path(soil,'-65 22C-70 -2 -52 4 -44 16C-36 25 -24 9 -13 21C-2 36 9 31 8 46C6 57 -13 53 -20 61C-44 58 -62 43 -65 22')
  oval(-42,31,13,10,dirt)
  oval(19,-54,17,12,soil)
  oval(42,-42,8,7,dirt)
  oval(22,22,6,5,dirt)
  oval(-14,6,6,6,soil)
  oval(36,37,4,4,soil)
})
// Tipped terracotta pot
local(727,718,-27,()=>{
  oval(185,0,54,111,'a93429')
  path(fade('ff9249','b93127',530,801),'0 -151L188 -115C250 -92 252 94 188 115L0 151')
  path('ffb75c','44 -129L179 -103C190 -101 198 -93 199 -84L55 -102')
  path('ad3427','30 -147C161 -103 154 104 36 144L0 151')
  path('ff7340','0 -163L49 -163C160 -156 165 154 49 163L0 163')
  oval(0,0,105,163,fade('ffb665','ed512e',571,851))
  oval(-3,0,88,142,'932e25')
  oval(-7,10,79,128,dirt)
  oval(-21,49,68,92,soil)
})
// Plant bent over the rim
path('165651','699 745C585 594 705 338 856 391',16)
path('319269','696 729C601 569 718 344 856 389',7)
function leaf(x:number,y:number,a:number,k:number){
  local(x,y,a,()=>{
    path('145654','0 0C38 -106 135 -68 180 -24C138 -29 99 71 0 0')
    path('269776','0 0C38 -106 135 -68 180 -24C99 -41 86 -24 0 0')
    path('78c476','6 -3C58 -33 106 -40 143 -33C86 -32 57 -14 6 -3')
  },k)
}
leaf(660,607,-26,1.2)
leaf(674,497,-89,.74)
leaf(726,422,-61,.69)
leaf(666,559,16,.73)
function daisy(){
  for(let i=0;i<10;i++)local(0,0,i*36,()=>{
    oval(0,-48,22,43,'ffe2aa')
    oval(0,-52,22,41,white)
    oval(0,-38,7,18,'ffe2aa')
  })
  oval(0,3,38,37,'df6d22')
  oval(0,-2,36,35,'ffb313')
  oval(-7,-12,22,14,'ffda38',-24)
}
local(858,374,8,daisy,.94)
// Spilled soil
let seed=42
function random(){seed=seed*16807%2147483647;return seed/2147483647}
function pebble(x:number,y:number,r:number){
  oval(x,y+r*.5,r*1.16,r*.54,'cb7951')
  oval(x,y,r,.86*r,dirt)
  oval(x-r*.12,y-r*.26,r*.81,r*.52,soil)
}
for(let i=0;i<60;i++)pebble(414+random()*542,842+random()*96,2+random()**3*11)
path(dirt,'443 876C536 842 604 775 642 729C691 677 766 720 760 805C844 828 871 894 771 905C715 925 634 889 573 910C511 930 396 900 443 876')
for(let i=0;i<310;i++){
  const x=441+random()*392,t=1-Math.abs(x-650)/219
  const y=883-148*t*random()+random()*23
  oval(x,y,5+random()*19,5+random()*13,[soil,dirt,'613431','824837'][i%4])
}
for(let i=0;i<58;i++)oval(536+random()*215,819+random()*70,2+random()*4,2,'bd7247',random()*180)
for(const [x,y,a] of [[374,960,-51],[274,913,-78],[126,914,-44]])local(x,y,a,()=>beans(soil),.62)
for(const [x,y,r] of [[594,647,8],[601,681,5],[592,707,10],[597,751,4],[579,726,3]])oval(x,y,r,r*.9,soil)
local(32,14,0,()=>{
oval(836,949,43,10,'e7a368',-17)
path('fffbeb','794 959C831 935 860 899 878 923C890 945 838 963 794 959')
path('ffe2aa','794 959C819 948 838 946 852 935C841 951 816 958 794 959')
})
function glint(x:number,y:number,k:number){
  local(x,y,0,()=>path('fffbea','0 -36C4 -6 7 -5 25 0C6 4 5 8 0 36C-5 8 -6 4 -25 0C-7 -5 -4 -6 0 -36'),k)
}
glint(669,196,1.2)
glint(717,151,.56)
glint(56,240,.85)
glint(342,530,.4)
glint(280,105,.54)
glint(959,478,.71)
 
// Box filter, then PNG Sub filtering for the horizontal runs of color.
const pixels=Buffer.alloc(1024*(1+3072))
let pos=0
for(let y=0;y<N;y+=S){
  pixels[pos++]=1
  let pr=0,pg=0,pb=0
  for(let x=0;x<N;x+=S){
    let r=0,g=0,b=0
    for(let j=y;j<y+S;j++)for(let i=x;i<x+S;i++){
      const c=canvas[j*N+i]
      r+=c>>16;g+=c>>8&255;b+=c&255
    }
    r=Math.round(r/S/S);g=Math.round(g/S/S);b=Math.round(b/S/S)
    pixels[pos++]=r-pr;pixels[pos++]=g-pg;pixels[pos++]=b-pb
    pr=r;pg=g;pb=b
  }
}
function chunk(name:string,data:Buffer){
  const buf=Buffer.alloc(12+data.length)
  buf.writeUInt32BE(data.length)
  buf.write(name,4)
  data.copy(buf,8)
  buf.writeUInt32BE(crc32(buf.subarray(4,-4)),buf.length-4)
  return buf
}
const png=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.from('00000400000004000802000000','hex')),
  chunk('IDAT',deflateSync(pixels,{level:9})),chunk('IEND',Buffer.alloc(0))])
const dir=process.env.OUTPUT_DIR||'/output'
mkdirSync(dir,{recursive:true})
writeFileSync(join(dir,'entry.png'),png)
