// vBay = bay count, storey count and relative aperture. vHouse stores
// the atlas row, parcel seed, width and height in metres.
export const declarations = /* glsl */`
flat in vec4 vBay,vHouse,vCoat;
flat in vec2 vFamily;
uniform sampler2D rooms,figures;
vec3 apartment(vec2 cell){
  vec3 a=fract(cell.xyx*vec3(.3171,.3199,.3473)+vHouse.y*vec3(.143,.157,.121));
  a+=dot(a,a.yzx+17.37);
  return fract((a.xxy+a.yzz)*a.zyx);
}
`

export const glazing = /* glsl */`
{
  vec2 grid=vCard*vBay.xy;
  vec2 dxGrid=dFdx(grid), dyGrid=dFdy(grid);
  vec2 line=clamp((abs(dxGrid)+abs(dyGrid))*.62,.0004,.52);
  vec2 wallUV=vCard*vHouse.zw;
  vec2 verge=min(wallUV,vHouse.zw-wallUV);
  vec4 water=texture2D(strokeSheet,page*vec2(.030,.012)+vHouse.y*.23);
  float stain=(water.r+water.g-1.)*.23+(s.g-.5)*.137;
  float age=vFamily.y/30., deco=vFamily.x/16.;
  vec4 brush=texture2D(strokeSheet,page*vec2(.26,.028)+deco);
  float weather=smoothstep(.34,.61,brush.g+.3*(water.a-.5));
  float pigment=.5+paint*.5;
  float dusk=.32+.68*(1.-night);
  float chalk=(s.b-.5)*.15+(b.r-.5)*.082;
  // Brush-wide tide marks and the cooler damp base of a building.
  lit*=1.+paint*(stain+chalk*.72+(weather-.46)*.147);
  lit+=paint*stain*vec3(.16,.035,-.10);
  lit*=.68+.32*smoothstep(.01,.73,verge.y+.14*stain);
  lit*=.73+.27*smoothstep(0.,2.,wallUV.y);
  lit+=vec3(.052,.009,.026)*(1.-smoothstep(.0,.153,verge.x))*(.5+bright);
  int style=int(round(vHouse.x));
  #ifdef MUTED
  // Every house its own stone or brick; and a wall that stood against a
  // neighbour is patched, streaked and pierced by a few odd windows.
  {
    float ownM=fract(vHouse.y*.6180+.31),grey=gray(lit);
    float redM=smoothstep(.10,.28,(vTint.r-vTint.g)/max(vTint.r,.01));
    vec3 stoneM=ownM<.34?vec3(1.03,.99,.92):ownM<.56?vec3(.95,.97,.99):ownM<.80?vec3(1.05,.97,.87):vec3(.86,.87,.88);
    vec3 brickM=ownM<.30?vec3(1.32,.94,.80)*1.12:ownM<.52?vec3(1.16,.97,.88)*.98:ownM<.72?vec3(1.10,1.01,.88)*1.34:ownM<.86?vec3(1.03,1.,.96)*1.26:vec3(1.36,.88,.72)*1.02;
    vec3 ownC=mix(grey*stoneM,grey*brickM,redM);
    lit=mix(lit,ownC,style<0?.80:.55);
    if(style<0&&vHouse.z>5.&&vHouse.w>9.){
      float weatherM=texture2D(strokeSheet,wallUV*vec2(.021,.006)+vHouse.y*.37).r;
      float drips=texture2D(strokeSheet,wallUV*vec2(.16,.009)+vHouse.y*.11).g;
      lit*=1.+(weatherM-.5)*.42+(drips-.5)*.24*smoothstep(0.,1.,vCard.y+.2);
      // The ghost of a lower neighbour long gone.
      vec3 goneM=apartment(vec2(3.,9.));
      float ghost=step(wallUV.y,vHouse.w*(.25+.4*goneM.x))*step(abs(vCard.x-goneM.y),.24+.2*goneM.z);
      lit*=mix(1.,.86+.24*goneM.z,ghost*step(.45,goneM.x));
      vec2 gridM=wallUV/vec2(4.2,3.7),dM=fwidth(gridM),cellM=floor(gridM),atM=gridM-cellM-.5;
      vec3 whoM=apartment(vec2(cellM.x+57.,.5)),oneM=apartment(cellM+vec2(23.,41.));
      float hasM=step(.52,whoM.x)*step(oneM.x,.86)*step(1.,cellM.y)*step(cellM.x*4.2+4.2,vHouse.z)*step(cellM.y*3.7+4.6,vHouse.w);
      vec2 halfM=vec2(.135+.05*whoM.y,.23),offM=abs(atM)-halfM,softM=clamp(dM,.004,.5);
      vec2 inM=1.-smoothstep(-softM,softM,offM),rimM=1.-smoothstep(-softM,softM,offM-vec2(.035,.045));
      float paneM=hasM*inM.x*inM.y,frameM=hasM*rimM.x*rimM.y;
      lit=mix(lit,lit*1.28+.03,frameM*(1.-paneM)*(.35+.65*step(atM.y,0.)));
      vec3 backM=reflect(-eye,N);
      vec3 seenM=clearSky(vec3(backM.x,abs(backM.y)+.12,backM.z))*mix(.34+.22*oneM.y,.5,night);
      seenM=mix(seenM,vec3(1.25,.86,.46)*(.6+.5*oneM.y),night*step(.74,oneM.z));
      seenM*=1.-.5*(1.-smoothstep(.01,.03+softM.y,abs(atM.y)));
      lit=mix(lit,seenM,paneM*.94);
    }
  }
  #endif
  if(style>=0){
    bool tower=style==3, horizontal=style==4;
    bool masonry=style==0||style==1, fluted=style==2;
    float clear=tower?1.:(horizontal?.53:.0);
    vec2 cell=floor(grid);
    vec2 loc=grid-cell-.5;
    vec3 temper=apartment(cell);
    vec3 run=apartment(vec2(floor(cell.x*(tower?.219+.146*age:.38)),cell.y+131.));
    float floorLight=apartment(vec2(.5,cell.y+71.)).r;
    float seed=fract(vHouse.y*.241);
    float bay=apartment(vec2(cell.x+17.,.5)).z;
    #ifdef CLEAR
    // Real coatings run from steel blue to sea green, never rose.
    #ifdef MUTED
    // Each tower's glass is of one make: steel blue, sea green, bronze,
    // silver or a deep grey.
    float make=fract(vHouse.y*.7549+.13);
    vec3 coated=make<.30?vec3(.74,.90,1.04):make<.48?vec3(.76,.98,.93):make<.62?vec3(1.04,.90,.76):make<.84?vec3(.98,1.,1.02):vec3(.58,.69,.80);
    coated*=.90+.16*dot(vCoat.rgb,vec3(.3,.55,.15));
    #else
    vec3 coated=mix(vec3(dot(vCoat.rgb,vec3(.3,.55,.15))),vCoat.rgb,.45)*vec3(.88,1.,1.08);
    #endif
    #else
    vec3 coated=vCoat.rgb;
    #endif
    float shake=mix(s.g,b.r,.44)-.5;
    float accent=clamp(.5+3.4*(water.b-.5)+1.2*shake,.0,1.);
    // Independent textile blinds. The fabric leaves a narrow line of
    // reflected light at the hem, only visible on the nearest panes.
    float blind=step(.79,run.g)*step(.31,temper.r);
    float draw=.32+.39*run.b+.21*temper.b;
    float climate=.5*smoothstep(-12.,122.,p.y)+.5*vCard.y;
    // The floor and the apartment both influence whether a light is on.
    // Long strips in offices, adjacent pairs in private apartments.
    float gathering=mix(run.r,temper.r,tower||horizontal?.235+.245*deco:.52);
    #ifdef CLEAR
    gathering+=(.085-.62*(1.-quarter(p.xz,mains)))*night;
    #endif
    float late=smoothstep(.83,.992,floorLight)*(.181+.112*clear);
    float brightRoom=smoothstep(.793,.854,gathering+late+.16*(seed-.5));
    float dimRoom=smoothstep(.57,.705,gathering+late);
    float warm=brightRoom+dimRoom*(1.-brightRoom)*.46;
    float lamp=step(.5,brightRoom), soft=step(.52,dimRoom);
    // Vary the cadence by row and column. Neighbours with their lights
    // on never share the same silhouette, even in an all-night office.
    vec2 drift=floor(cell*vec2(.339,.263)+vec2(seed,deco));
    float choice=fract(.383*cell.x+.211*cell.y+.052*(temper.g-.5)+seed);
    float shifting=drift.x+drift.y;
    float design=mix(floor(choice*9.),9.+mod(cell.x+2.*cell.y+shifting,4.),soft);
#ifdef ROOM_PICTURES
    // A map that defines ROOM_PICTURES lights its rooms from that many
    // pictures of the sheet, hashed by window and row.
    design=mix(design,mod(13.+floor(fract(.6180*cell.x+.3819*cell.y+.2713*shifting+temper.g)*ROOM_PICTURES),16.),lamp);
#else
    design=mix(design,13.+mod(cell.x+cell.y+shifting,3.),lamp);
#endif
    // Keep the reflection in the same direction on paired windows.
    bool turn=(dot(vec3(.94,0.,.26),N)<0.)!=(temper.b>.778);
    float dir=turn?-1.:1.;
    vec2 fill=vBay.zw;
    vec2 cut=loc/fill+.5;
    // A small reveal, seen in perspective when skimming the facade.
    float slant=dot(eye,vec3(N.z,0.,-N.x));
    float recess=(.056-clear*.049)*(1.-smoothstep(24.,133.,dist));
    vec2 jamb=vec2(slant,eye.y)*recess;
    vec2 offset=cut-jamb;
    vec2 pos=clamp(offset,.0,1.);
    vec2 edge=abs(loc)-fill*.5;
    vec2 a=1.-smoothstep(-line,line,edge);
    #ifdef CLEAR
    // Bays and floors finer than the picture's own points would beat
    // against them in rings: there a wall takes their average instead.
    vec2 fineB=smoothstep(vec2(.28),vec2(.62),vec2(length(vec2(dxGrid.x,dyGrid.x)),length(vec2(dxGrid.y,dyGrid.y))));
    a=mix(a,min(fill,1.),fineB);
    #endif
    float aperture=a.x*a.y;
    vec2 inside=smoothstep(vec2(.0),line*.65+.005,min(offset,1.-offset));
    #ifdef CLEAR
    inside=mix(inside,vec2(.85),fineB);
    #endif
    float deep=inside.x*inside.y;
    vec2 atlas=vec2(.0625,.166666667);
    vec2 tex=vec2(design,5.-vHouse.x)+.5+(pos-.5)*vec2(.977*dir,.985);
    vec2 scale=atlas*vec2(dir,1.)/fill;
    vec2 gx=clamp(dxGrid*scale,-atlas*.16,atlas*.16);
    vec2 gy=clamp(dyGrid*scale,-atlas*.16,atlas*.16);
    vec3 room=textureGrad(rooms,atlas*tex,gx,gy).rgb;
    // A few tenants pass through a pool of light. Project at room depth,
    // in metres, so the same figure can cross two very different bays.
    if(soft>.5 && temper.g>.672 && dist<116. && aperture>.01){
      float role=floor(fract(temper.b*3.629+bay)*4.);
      bool walking=role<2.;
      float pace=1.13+.338*temper.r;
      float clock=time*(walking?pace/1.44:.17)+run.g*7.;
      float frame=floor(fract(clock)*8.);
      vec2 size=vHouse.zw/vBay.xy;
      vec2 roomPoint=(offset-.5)*size*fill;
      roomPoint.y+=.5*size.y;
      roomPoint-=.326*vec2(slant,eye.y);
      float runLength=size.x+3.61;
      float person=walking?(fract(time*pace/runLength+temper.b)-.5)*runLength:(temper.b-.5)*size.x*.638;
      float direction=run.b>.5?-1.:1.;
      vec2 spot=vec2((roomPoint.x*direction-person)*.53+.5,roomPoint.y*.522);
      if(min(spot.x,spot.y)>.008 && max(spot.x,spot.y)<.992){
        vec2 sprite=(spot+vec2(frame,3.-role))*vec2(.125,.25);
        vec2 mask=textureLod(figures,sprite,clamp(log2(max(.036*dist,1.)),0.,2.1)).rg;
        float amount=(1.-smoothstep(86.,116.,dist))*.916;
        vec3 silhouette=mix(vec3(.097,.088,.186),vec3(.301,.118,.21),temper.r);
        room=mix(room,silhouette,mask.r*amount)+vec3(.376,.232,.117)*mask.g*amount;
      }
    }
    float curtain=smoothstep(draw-line.y,draw+line.y,pos.y);
    float chin=curtain-smoothstep(draw+.023-line.y,draw+.023+line.y,pos.y);
    vec3 shade=mix(vec3(.204,.17,.262),vec3(.405,.24,.287),run.g);
    room=mix(room,shade+room*.21,.82*blind*curtain);
    room+=vec3(.23,.12,.064)*chin*blind;
    room*=vec3(.876,.91,.97)+temper.gbr*vec3(.154,.1,.105);
    room*=.86+.28*temper.b;
    room+=vec3(.07,.045,.018)*max(0.,bay-.63);
    // Wet limestone sills, the black print at the foot of a mullion,
    // and runoff trails which continue into the spandrel below.
    float row=loc.y+fill.y*.5;
    float width=1.-smoothstep(-line.x,line.x,edge.x-.048);
    float ledge=width*(smoothstep(-.041-line.y,-.041+line.y,row)-smoothstep(-line.y,line.y,row));
    float shadowLine=width*(smoothstep(-.085-line.y,-.085+line.y,row)-smoothstep(-.04-line.y,-.04+line.y,row));
    #ifdef CLEAR
    ledge*=1.-fineB.y;
    shadowLine*=1.-fineB.y;
    #endif
    float header=smoothstep(.008-line.y,.052+line.y,edge.y)*width;
    float ends=1.-smoothstep(.027,.081,abs(edge.x)+.033*(water.a-.5));
    float rimPaint=.5+.5*paint;
    float drip=ends*header*max(0.,-loc.y)*(.29+.31*water.g);
    vec3 lip=mix(vec3(.62,.52,.48),vTint,.37);
    if(masonry||style==5){
      lit*=1.-.31*shadowLine-drip*rimPaint;
      lit+=ledge*(.128+bright*.113)*lip*(.34+.66*(1.-night))*(.7+.52*temper.b);
      float lintel=width*(smoothstep(-line.y,line.y,edge.y)-smoothstep(.051-line.y,.051+line.y,edge.y));
      if(loc.y>0.)lit+=lintel*lip*(.034+.067*seed);
    } else {
      float column=.5-abs(loc.x);
      float flange=1.-smoothstep(.029-line.x,.029+line.x,column);
      float tongue=1.-smoothstep(.014-line.x,.014+line.x,abs(column-.076));
      float jambs=1.-smoothstep(.015-line.x,.015+line.x,abs(edge.x-.04));
      float waterline=smoothstep(.314-line.y,.314+line.y,loc.y);
      #ifdef CLEAR
      flange*=1.-fineB.x;
      tongue*=1.-fineB.x;
      jambs*=1.-fineB.x;
      waterline=mix(waterline,.2,fineB.y);
      #endif
      if(fluted){
        lit*=.62+.38*(1.-width)+.31*flange+.18*tongue;
        #ifdef MUTED
        lit*=1.+.16*jambs+.14*ledge;
        #else
        lit+=vec3(.14,.108,.052)*jambs*(.41+.63*bright);
        lit+=vec3(.22,.107,.041)*ledge;
        #endif
      }else{
        lit*=.79+.25*waterline-.23*flange-.34*shadowLine;
        lit+=lip*ledge*(.19+.21*bright);
      }
    }

    // The drag of rain down the wall, repointed brickwork and ceramic
    // bands at the feet of apartment windows.
    float summer=(.24+.38*age)*pigment;
    float runnel=smoothstep(.44,.67,brush.g+.07*(b.g-.5)-.17*edge.y);
    float scar=smoothstep(.62,.72,w.g+.25*(water.b-.5));
    if(masonry||fluted||style==5){
      float streak=ends*max(.0,-loc.y)*.8+max(.0,.4-weather);
      lit*=1.+summer*((runnel-.5)*.16+scar*.21-.4*streak);
      lit+=vec3(.047,.036,.02)*scar*accent*summer;
      if(masonry&&age>.49) {
        float blot=smoothstep(.45,.92,w.b+shake*.62+(water.r-.5));
        lit+=blot*vec3(.098,.049,.017)*pigment*dusk;
      }
    }
    // A deliberately simplified opposite skyline at street width. Its
    // reflection moves across the fixed painted interiors as the eye moves.
    #ifdef MUTED
    // A pane is flat, whatever the wall round it is laid of.
    N=normalize(vForm);
    #endif
    vec3 ray=reflect(-eye,N);
    float paneDepth=48./max(.27,dot(ray,N));
    vec3 street=p+ray*paneDepth;
    float avenue=dot(street,vec3(N.z,0.,-N.x));
    float course=floor((avenue+4.)*.044);
    float reflection=apartment(vec2(course,.25)).z;
    float horizon=street.y-8.-reflection*(53.+p.y*.22);
    float sky=smoothstep(-2.,2.,horizon);
    float west=clamp(.45+.55*dot(ray,sun),0.,1.);
    float alignment=max(0.,dot(ray,sun));
    float glare=pow(alignment,22.);
    float streak=pow(alignment,106.);
    float strip=fract((p.y+18.)*.016+vCard.x*.34+age);
    float flare=smoothstep(.82,.97,strip+.014*(s.g-.5));
    float shine=clamp(.47+ray.y*.68+glare*.36,0.,1.);
    vec3 overcast=mix(vec3(.095,.135,.28),vec3(.48,.49,.78),shine);
    overcast=mix(overcast,vec3(.98,.43,.32),west*west*.73);
    overcast+=vec3(.87,.46,.31)*glare+vec3(1.47,.793,.42)*streak;
    vec3 metal=mix(vec3(1.),vTint*1.03+vec3(.49,.54,.52),clear*.91);
    overcast*=metal;
    vec3 nearSky=mix(vec3(.092,.075,.176),vec3(.22,.214,.39),reflection);
    // Broad lozenges of a different value on each curtain wall, as if
    // the long lines had been inked by hand on separate cel layers.
    nearSky*=metal*(.84+.23*temper.b);
    vec3 city=mix(nearSky,overcast,sky);
    city*=.73+.24*temper.b+.138*climate+.087*accent;
    city+=clear*flare*vec3(.066,.058,.098);
    city+=vec3(.126,.034,-.042)*(bay-.44)*clear;
    city+=vec3(.094,.044,.026)*(weather-.5)*paint;
    city=mix(city,city*vec3(.18,.29,.65),night);
    #ifdef CLEAR
    // The real sky over the roofs opposite; those roofs in shade below it.
    vec3 blocks=mix(vec3(.27,.31,.36)+.16*reflection,vec3(.022,.024,.036),night);
    city=mix(blocks,clearSky(ray),sky)*metal*(.86+.2*temper.b);
    #ifdef MUTED
    // What truly stands before the glass: the row across the street, its
    // front in the sun when this one is in shade, a taller row behind it,
    // and the sky, each pane a hair out of true with the next.
    // (Only where there is glass; no derivatives, so it may be skipped.)
    if(aperture>.004){
    vec3 rayM=normalize(ray+vec3(temper.r-.5,(temper.g-.5)*.8,temper.b-.5)*.030*(1.-max(fineB.x,fineB.y)));
    float ahead=max(.16,dot(rayM,N)),litM=max(0.,dot(-N,sun));
    vec3 seenM=clearSky(rayM);
    vec3 lowM=clearSky(normalize(vec3(rayM.x,.03,rayM.z)));
    vec3 dayM=vec3(.30,.33,.38)+vec3(.62,.54,.43)*litM;
    for(int row=1;row>=0;row--){
      float deepM=row==0?44.:170.;
      vec3 hit=p+rayM*deepM/ahead;
      float lane=dot(hit,vec3(N.z,0.,-N.x)),wide=row==0?27.:41.;
      vec3 who=apartment(vec2(floor(lane/wide)+float(row)*37.,.25));
      float roofM=row==0?8.+62.*who.z*who.z:40.+150.*who.x*who.x;
      float overM=smoothstep(-1.2,1.2,(hit.y-roofM)*.6);
      vec3 stoneM=mix(vec3(.62,.50,.42),vec3(.72,.74,.76),who.y)*(.72+.4*who.x);
      vec2 gridR=vec2(hit.y/3.9,lane/3.4),blurR=vec2((dist+deepM/ahead)*.00034/max(.3,1.-abs(rayM.y)));
      vec2 openR=(1.-smoothstep(.02,.11,max(blurR.x,blurR.y)))*vec2(1.-smoothstep(60.,220.,dist));
      float bandM=mix(.86,.78+.18*smoothstep(.36,.46,fract(gridR.x)),openR.x),bayM=mix(.90,.82+.14*smoothstep(.30,.40,fract(gridR.y)),openR.y);
      vec3 frontM=mix(stoneM*pow(dayM*(row==0?.8:1.1),vec3(.4545))*bandM*bayM,vec3(.022,.024,.036)+vec3(.30,.20,.10)*step(.90,fract(who.x*7.+floor(hit.y/3.9)*.37+floor(lane/3.4)*.61)),night);
      frontM=mix(frontM,lowM,row==0?.05:.26);
      seenM=mix(frontM,seenM,overM);
    }
    city=seenM*mix(vec3(.94),coated,.35+.45*clear);
    city+=vec3(2.6,2.2,1.6)*pow(max(0.,dot(rayM,sun)),340.)*bright*(.4+.6*clear);
    }
    #else
    city+=(1.-night)*clear*flare*vec3(.05);
    #endif
    // By day a room is dark behind its glass; after dark its lamp is bright.
    room*=mix(.42,1.15+1.5*warm,night)*mix(vec3(1.),vec3(1.10,1.02,.80),night);
    #endif
    float silver=clamp(.157+.387*clear+.22*rim+.15*(temper.b-.5),.064,.79);
    silver=clamp(silver+vCoat.a,.05,.81)*(1.-.54*warm);
    #if defined(CLEAR) && defined(MUTED)
    float grazeM=1.-clamp(dot(eye,N),0.,1.);
    silver=clamp((.24+.30*clear)*(1.-.5*warm*night)+.70*grazeM*grazeM*grazeM,.1,.93);
    #endif
    float luminous=.71+.29*dimRoom+.24*brightRoom;
    #ifdef CLEAR
    luminous*=mix(1.,.16+1.05*warm,night);
    #else
    luminous*=1.-night*(.32-.48*warm);
    #endif
    vec3 glassColor=mix(room*luminous,city,silver);
    if(tower||horizontal){
      // A broken diagonal catches only on uninterrupted ribbons of glass.
      // The reflected edge moves with the viewer. The rain stays fixed.
      float rayline=fract((avenue*.017+street.y*.033)*.48-.27*deco);
      float sha=smoothstep(.36,.49,rayline+.046*weather);
      float glint=sha*(1.-smoothstep(.516,.683,rayline));
      vec3 flash=vec3(.065,.122,.207)*(.2+.8*sky)*dusk;
      #ifndef MUTED
      glassColor+=flash*glint*(.41+accent)*(.51+.62*paint);
      #endif
      #ifndef MUTED
      glassColor*=mix(coated,vec3(1.),warm*.383);
      #endif
      lit*=mix(vec3(1.),coated,.53);
    }
    glassColor+=glare*(1.-night)*vec3(.33,.161,.079)*(.37+.55*clear)*bright;
    glassColor+=streak*vec3(.47,.18,.097)*(.7+.3*clear)*bright*(.54+.66*temper.g);
    float ink=1.-smoothstep(.004,.027+line.x,min(pos.x,1.-pos.x));
    glassColor*=1.-ink*.32;
    glassColor+=vec3(.058,.026,.008)*bright*(.3+temper.g);
    #ifndef MUTED
    glassColor+=vec3(.17,.054,.19)*(water.g-.5)*paint;
    #endif
    // In shadow the reveal stays much darker than the view through it.
    #ifdef MUTED
    vec3 reveal=glassColor*.42;
    #else
    vec3 reveal=lit*vec3(.48,.49,.72)+vec3(.018,.008,.025);
    #endif
    glassColor=mix(reveal,glassColor,deep);
    lit=mix(lit,glassColor,aperture);
    #ifdef CLEAR
    // One in four of the tall towers wear a line of light down their edges
    // and round their crown, each in its own colour, breathing slowly.
    #ifndef MUTED
    if(night>.01&&vHouse.w>58.&&vHouse.z>9.){
      float own=fract(vHouse.y*.6180+.17);
      if(own<.28){
        float hue=fract(own*35.7);
        vec3 neon=hue<.34?vec3(.20,.72,1.5):hue<.58?vec3(1.5,1.02,.48):hue<.78?vec3(1.5,.34,.26):vec3(.30,1.3,.72);
        float thin=.32+.0011*dist;
        float strip=1.-smoothstep(thin,thin*1.5,min(verge.x,vHouse.w-wallUV.y));
        float wave=.72+.28*sin(wallUV.y*.05-time*.9+own*40.);
        lit+=neon*strip*wave*night*1.15;
      }
    }
    #else
    // Manhattan's are few, plain and warm, at the crown alone.
    if(night>.01&&vHouse.w>90.&&vHouse.z>9.&&fract(vHouse.y*.6180+.17)<.16){
      float thin=.5+.0011*dist;
      lit+=vec3(1.25,1.02,.70)*(1.-smoothstep(thin,thin*1.5,vHouse.w-wallUV.y))*night*.8;
    }
    #endif
    #endif
  }
}
`

export const membrane = /* glsl */`
{
  vec2 felt=p.xz*vec2(.37,.19);
  vec4 dust=texture2D(strokeSheet,p.xz*vec2(.048,.067));
  vec4 dye=texture2D(strokeSheet,p.xz*vec2(.17,.71)+.57);
  vec2 strips=fract(felt+vec2(.019*(b.g-.5),.0));
  float seam=1.-smoothstep(.0,.035+fwidth(felt.x),min(strips.x,1.-strips.x));
  float feltPatch=step(.24,fract(dot(floor(felt),vec2(.216,.438))));
  float curb=min(min(vCard.x,vCard.y),min(1.-vCard.x,1.-vCard.y));
  float tar=smoothstep(.47,.71,dust.r*.61+dye.b*.39+.04*feltPatch);
  lit*=.61+.39*smoothstep(.001,.044,curb+.003*(dust.b-.5));
  lit*=.91+.07*feltPatch-.25*seam+(dust.g-.5)*.21;
  lit+=paint*vec3(.15,.04,.126)*(dye.g-.5);
  lit=mix(lit,lit*.69+vec3(.09,.14,.23)*(.23+rim)+solar*.47*tap,.58*tar);
}
`
