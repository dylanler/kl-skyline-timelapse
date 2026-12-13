import { clamp, lerp, phase, XYZ, XZ } from './geometry'

export const sites:XYZ[]=[[0,0,0],[-23,0,178],[-321,61,-161],[339,0,-701]]
export const exchangeSite:XZ=[1050,-790]
export const stadiumSite:XZ=[228,-475]
export const views=['Panorama','Petronas Twin Towers','KL Tower','Merdeka 118']
export const ranges=[[1991,2026],[1993,1998],[1991,1996.76],[2014,2024.03]]
export const floorHeight=[0,4.1,0,4.39]
export const tip=[0,451.9,421,678.9]

export interface Stage {
  height:number
  floors:number
  glass:number
  cranes:number
  workers:number
  finish:number
}
export function progress(year:number,id:number): Stage{
  let height=0,floors=0,glass=0,cranes=0,workers=0,finish=0
  if(id===1){
    const core=phase(year,1994.23,1996.01)
    floors=88*phase(year,1994.3,1996.065)
    glass=88*phase(year,1994.62,1996.47)
    height=core*360.8+phase(year,1996.01,1996.186)*91.1
    finish=phase(year,1996.23,1998)
    if(year>=1993.25 && year<1998){
      cranes=year<1994.23?2:year<1996.09?4:year<1996.42?2:0
      workers=Math.round(380+2020*Math.sin(Math.PI*phase(year,1993.25,1998))**1.6)
    }
  }else if(id===2){
    height=phase(year,1994.335,1994.54)*244+phase(year,1994.54,1994.66)*92.5+phase(year,1994.66,1994.7)*84.5
    finish=phase(year,1994.7,1996.55)
    if(year>=1991.75&&year<1996.55){
      cranes=year<1992.5?0:year<1994.7?1:0
      workers=Math.round(90+360*Math.sin(Math.PI*phase(year,1991.75,1996.55)))
    }
  }else if(id===3){
    floors=118*phase(year,2016.21,2021.43)
    glass=118*phase(year,2017.15,2022.1)
    height=phase(year,2015.985,2021.27)*518.02+phase(year,2021.27,2021.91)*160.88
    finish=phase(year,2022,2024)
    if(year>=2014&&year<2024){
      cranes=year<2016?1:year<2021.43?3:year<2022.09?1:0
      workers=Math.round(560+3440*Math.sin(Math.PI*phase(year,2014,2024))**1.7)
    }
  }
  return {height,glass,floors,cranes,workers,finish}
}

export const months='January February March April May June July August September October November December'.split(' ')
export function date(t:number,short=false){
  const m=months[Math.min(11,Math.floor((t%1)*12+.00001))]
  return (short?m.slice(0,3):m)+' '+Math.floor(t)
}
type Chapter=[number,number,string,string]
const chapters:Chapter[]=[
  [1991,0,'The skyline before the boom','Bukit Nanas rises above the streets of central Kuala Lumpur.'],
  [1991.75,2,'Ground breaks on Bukit Nanas','Excavation begins for a new communications tower.'],
  [1992.5,2,'KL Tower takes root','Crews prepare the hilltop foundation and basement.'],
  [1993.25,1,'Excavation begins at KLCC','The former racecourse makes way for two 88-storey towers.'],
  [1993.29,2,'A foundation on the hill','The concrete base of Menara Kuala Lumpur is complete.'],
  [1993.59,1,'Deep foundations','Crews anchor the Petronas foundations deep below the city.'],
  [1994.25,1,'The twin cores rise','Reinforced concrete cores lead the steel and glass façades.'],
  [1994.335,2,'KL Tower rises','The fluted concrete shaft climbs above the forest canopy.'],
  [1994.54,2,'The tower head takes shape','Observation decks fan out above the slender shaft.'],
  [1994.70,2,'The antenna reaches 421 m','The final mast tops out above Bukit Nanas.'],
  [1995.02,1,'A race to the sky','Two construction teams race to build the matching towers.'],
  [1995.50,1,'Preparing the skybridge','Crews assemble the double-deck bridge between the towers.'],
  [1995.584,1,'The skybridge lift','Hydraulic jacks lift the centre span towards levels 41 and 42.'],
  [1995.652,1,'Two towers, one skybridge','The 750-tonne skybridge connects the towers 170 m above KL.'],
  [1996.186,1,'Twin pinnacles crowned','The two stainless-steel pinnacles reach 451.9 m.'],
  [1996.47,1,'Wrapped in steel and glass','Sunshades and curtain walls complete the twin façades.'],
  [1996.55,2,'Observation deck opens','The first visitors look out over KL from 276 m up.'],
  [1996.75,2,'KL Tower inaugurated','Menara Kuala Lumpur officially opens atop Bukit Nanas.'],
  [1997,1,'The first tenants move in','Petronas staff start work high above the city.'],
  [1998,1,'The tallest buildings on Earth','The Petronas Twin Towers claim the world height record.'],
  [1999.66,0,'The twins officially open','Kuala Lumpur celebrates the towers on National Day.'],
  [2004,0,'Still the tallest twins','Taipei 101 takes the height record. KL keeps the tallest pair.'],
  [2010,0,'A changing city centre','New high-rises fill the streets around the towers.'],
  [2014,3,'Merdeka 118 breaks ground','A new chapter begins beside historic Stadium Merdeka.'],
  [2015.3,3,'Foundations for a megatall','Deep piles and a reinforced raft will carry 118 storeys.'],
  [2016.21,3,'The concrete core climbs','Floor plates follow the core above the stadium.'],
  [2017.16,3,'A crystalline façade','Angled panels of glass begin to wrap the tower.'],
  [2019.05,3,'Above the halfway mark','The tower’s diamond facets emerge over central KL.'],
  [2021.43,3,'Level 118 reached','Crews finish the roof slab and continue work on the spire.'],
  [2021.91,3,'Merdeka 118 tops out','The off-centre spire takes the tower to 678.9 m.'],
  [2022.12,3,'The glass envelope closes','The last panels complete the faceted exterior.'],
  [2023.84,3,'Final touches','The tower lights up as crews finish the interiors.'],
  [2024.025,3,'Merdeka 118 inaugurated','At 678.9 m, it becomes the world’s second-tallest building.'],
  [2026,0,'A skyline transformed','Three landmarks trace 35 years of change in Kuala Lumpur.']
]
export const milestones=views.map((_,id)=>chapters.filter(c=>!id||id===c[1]))
export function chapter(id:number,t:number):Chapter {
  const list=milestones[id]
  for(let i=list.length-1;i>=0;i--)if(t+.000001>=list[i][0])return list[i]
  return [ranges[id][0],id,'Before construction',views[id]+' • '+date(list[0][0])+' marks the first site works.']
}

// Map a second of playback to different amounts of historical time. Hold the
// brief lift and mast sequences long enough to read them even in panorama.
export function advance(id:number,t:number,dt:number){
  const end=ranges[id][1]
  const cuts=[
    [1991,1.5],[1993.25,3],[1994.22,9],[1994.335,21],[1994.71,8],
    [1995.5,13],[1995.584,55],[1995.652,8],[1996.01,16],[1996.19,3],
    [1996.8,1.8],[1998,.45],[2014,2],[2016,3.4],[2021.27,5],[2021.94,1.6],[2024,1],[2026,1]
  ]
  for(let i=1;i<cuts.length;i++){
    if(t>=cuts[i][0])continue
    let seconds=cuts[i-1][1]
    if(id===2) seconds*=1.65
    if(id===1&&t<1994.335) seconds*=1.35
    if(id===3) seconds*=1.42
    const next=cuts[i][0]
    const delta=(next-t)*seconds
    if(delta>dt) return Math.min(end,lerp(t,next,clamp(dt/delta)))
    t=next; dt-=delta
  }
  return end
}
