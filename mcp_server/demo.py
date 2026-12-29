"""Pipe check.py stdout here. Requires Pillow, DejaVu fonts and FFmpeg."""
import json,sys,subprocess,math
from PIL import Image,ImageDraw,ImageFont
from functools import lru_cache
d=json.load(sys.stdin)
raw=d["input"]
out=d["result"]["text"]
@lru_cache(None)
def font(size,bold=False):
    return ImageFont.truetype('DejaVuSans'+('-Bold' if bold else '')+'.ttf',size)
green='#103b35';mint='#a5f2ce';cream='#f7f6ee'
proc=subprocess.Popen('ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgb24 -s 864x1080 -r 24 -i - -vcodec libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -movflags +faststart PromptGuard-demo.mp4'.split(),stdin=subprocess.PIPE)
scenes=[
 ('A bug report needs help.','Does the agent need Alice’s email?','LOCAL FILE   /   demo.txt',raw,'The error code matters. The email is personal.'),
 ('Start with a local file.','Choose one draft before the server starts.','LOCAL SCAN   /   3 MATCHES',raw,'Two references to Alice. One email address.'),
 ('Ask for the masked draft.','The agent calls a tool with no file path.','MCP REQUEST','masked_draft()','The server returns the prepared text.'),
 ('Keep the clues.','The same person gets the same label.','MCP RESPONSE',out,'Error 503 and the sequence of events stay intact.'),
 ('Share the issue.','Keep personal details out of the handoff.','PROMPTGUARD   /   LOCAL MCP',out,'Review for missed details before sharing.')]
for frame in range(24*25):
    i=frame//120
    t=frame%120/24
    title,sub,label,body,note=scenes[i]
    im=Image.new('RGB',(864,1080),green)
    g=ImageDraw.Draw(im)
    def write(x,y,s,size,color=cream,b=False):
        while g.textlength(s,font(size,b))>864-x-48:size-=1
        g.text((x,y),s,font=font(size,b),fill=color)
    write(54,55,'PromptGuard',34,mint,True)
    write(590,65,'MCP   /   DEMO',22)
    y=int(28*max(0,1-t*2)**3)
    write(54,195+y,title,54,cream,True)
    write(54,283+y,sub,30)
    g.rounded_rectangle((48,390+y,816,745+y),30,cream)
    write(84,432+y,label,22,green,True)
    g.line((84,487+y,770,487+y),fill='#c5d8ce',width=2)
    lines=body.replace(' twice. ',' twice.\n').splitlines()
    for j,line in enumerate(lines):
        x=84
        for word in line.split():
            highlight=(i==1 and word.startswith(('Alice','alice@'))) or (i>=3 and word.startswith('[')) or (i==4 and word=='503.')
            f=font(28,highlight)
            w=g.textlength(word,f)
            yy=538+j*78+y
            if highlight and t>0.5+j*0.4:g.rounded_rectangle((x-3,yy-5,x+w+4,yy+41),7,'#ffd7b6' if i==1 else '#a4eccb')
            g.text((x,yy),word,font=f,fill=green)
            x+=w+10
    write(54,820,note,28,cream,True)
    write(54,925,'Synthetic example   •   Local rules can miss PII',23,mint)
    write(54,974,'github.com/Shrey-Kashyap/PromptGuard',22)
    g.rectangle((0,1068,864*(frame+1)/600,1080),fill=mint)
    if frame%120<10 and i: im=Image.blend(last,im,(frame%120+1)/10)
    if frame%120==119:last=im
    proc.stdin.write(im.tobytes())
proc.stdin.close()
assert proc.wait()==0
