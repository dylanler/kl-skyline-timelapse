// A small generative score. Nothing is created until the user enables sound.
export class Soundscape {
  private ctx?:AudioContext
  private bus!:GainNode
  private echo!:DelayNode
  private rain!:GainNode
  private traffic!:GainNode
  private mood=0
  private beat=0
  private next=0
  private enabled=false
  private timer?:number
  construction=false

  weather(mood:number) {
    this.mood=mood
    if(!this.ctx)return
    const now=this.ctx.currentTime
    this.rain.gain.setTargetAtTime(mood===1?.126:0,now,.35)
    this.traffic.gain.setTargetAtTime([.13,.092,.058,.021][mood],now,.5)
  }

  toggle(){
    if(!this.ctx){
      const c=this.ctx=new AudioContext()
      this.bus=c.createGain()
      this.bus.gain.value=0
      this.bus.connect(c.destination)
      this.echo=c.createDelay(2)
      this.echo.delayTime.value=.53
      const feedback=c.createGain()
      feedback.gain.value=.33
      this.echo.connect(feedback).connect(this.echo)
      feedback.connect(this.bus)
      // Distant filtered traffic, slowly modulated like a passing train.
      const noise=c.createBuffer(1,c.sampleRate*4,c.sampleRate)
      const samples=noise.getChannelData(0)
      for(let j=0;j<samples.length;j++)samples[j]=Math.random()*2-1
      const bed=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain()
      bed.buffer=noise;bed.loop=true
      filter.type='lowpass';filter.frequency.value=340
      const wave=c.createOscillator(),lfo=c.createGain()
      wave.frequency.value=.075;lfo.gain.value=140
      this.traffic=gain
      this.rain=c.createGain()
      this.rain.gain.value=0
      this.rain.connect(this.bus)
      // Decorrelated drops on either side of the listener, with the high
      // frequencies softened as if heard from a sheltered observation deck.
      for(const side of [-1,1]){
        const shower=c.createBufferSource(),pan=c.createStereoPanner()
        const band=c.createBiquadFilter()
        shower.buffer=noise;shower.loop=true
        shower.playbackRate.value=1+side*.17
        pan.pan.value=side*.76
        band.type='bandpass';band.frequency.value=1800+side*380
        band.Q.value=.58
        shower.connect(band).connect(pan).connect(this.rain)
        shower.start(0,side<0?1.35:0)
      }
      this.weather(this.mood)
      wave.connect(lfo).connect(filter.frequency);wave.start()
      bed.connect(filter).connect(gain).connect(this.bus);bed.start()
    }
    const ctx=this.ctx
    this.enabled=!this.enabled
    window.clearTimeout(this.timer)
    if(this.enabled){
      void ctx.resume()
      this.next=Math.max(this.next,ctx.currentTime+.04)
      this.schedule()
    }else{
      this.timer=window.setTimeout(()=>{void ctx.suspend()},800)
    }
    this.bus.gain.setTargetAtTime(this.enabled?.52:0,ctx.currentTime,.12)
    return this.enabled
  }

  private note(f:number,t:number,volume:number,attack:number,decay:number,type:OscillatorType='sine',slide=0){
    const ctx=this.ctx!
    const osc=ctx.createOscillator(),env=ctx.createGain()
    osc.type=type
    osc.frequency.setValueAtTime(f,t)
    if(slide) osc.frequency.exponentialRampToValueAtTime(f*slide,t+.13)
    env.gain.setValueAtTime(.0001,t)
    env.gain.linearRampToValueAtTime(volume,t+attack)
    env.gain.exponentialRampToValueAtTime(.0001,t+attack+decay)
    osc.connect(env)
    env.connect(this.bus);env.connect(this.echo)
    osc.start(t);osc.stop(t+attack+decay+.03)
  }
  chime(){
    if(!this.enabled)return
    const t=this.ctx!.currentTime
    for(const [j,hz] of [587.33,880,1174.66,1761].entries())this.note(hz,t+.075*j,.046/(j+1),.03,2.5)
  }
  private schedule=()=>{
    if(!this.enabled)return
    const c=this.ctx!
    const chords=[[73.42,146.83,220,293.66,349.23],[58.27,174.61,220,293.66,349.23],
      [87.31,130.81,174.61,220,329.63],[65.41,130.81,196,293.66,329.63]]
    this.next=Math.max(c.currentTime,this.next)
    while(this.next<c.currentTime+.35){
      const t=this.next,id=this.beat%8
      const chord=chords[Math.floor(this.beat/8)%4]
      if(!id)chord.forEach((hz,i)=>{
        this.note(hz,t,.089/(1+i*.34),1.6,7.6)
        this.note(hz*1.003,t,.031/(i+1),2.3,7.4,'triangle')
      })
      if(id===2||id===5||id===7)this.note(chord[id%3+2]*2,t,.037,.012,2.7)
      if(this.mood===2&&id===4){
        for(let j=0;j<3;j++)this.note(3330-j*17,t+j*.09,.007,.013,.073,'sine',1.09)
      }
      if(this.mood===1&&id%3===0){
        this.note(620+Math.random()*475,t+.31,.015,.004,.083,'sine',.43)
      }
      if(this.construction){
        if(id%2===0)this.note(111,t,.091,.012,.46,'triangle',.47)
        if(id===3||id===6)for(const hz of [640,1700,2350])this.note(hz,t,.011,.004,.17,'triangle',.78)
      }
      this.beat++;this.next+=.76
    }
    this.timer=window.setTimeout(this.schedule,170)
  }
}
