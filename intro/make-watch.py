"""Add an optional 30 fps recorded transport, retaining TeXCast for live work."""
import sys,base64,json,subprocess
from pathlib import Path
folder=Path(__file__).resolve().parent
src=Path(sys.argv[1]) if len(sys.argv)>1 else folder/'build/release/SRKit-Gravity.html'
movie=Path(sys.argv[2]) if len(sys.argv)>2 else src.with_suffix('.mp4')
linked='--linked' in sys.argv
dest=src.with_name('SRKit-Watch-Linked.html' if linked else 'SRKit-Watch.html')
streams=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(movie)]))['streams']
assert len(streams)==1 and streams[0]['nb_frames']=='1262' and streams[0]['r_frame_rate']=='30/1'
s=src.read_text()
code=(folder/'watch.js').read_text()
data='./'+movie.name if linked else 'data:video/mp4;base64,'+base64.b64encode(movie.read_bytes()).decode()
assert "'" not in data and '<' not in data
def change(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b,1)
change('function cancel(){cancelAnimationFrame(raf);',code.replace('MOVIE_URL',data)+'\nfunction cancel(){detach();cancelAnimationFrame(raf);')
change('cancel();playing=false;\n // Keep the exact last presented component. There is no new time sample.', '''const wasRecorded=decoding;
 cancel();playing=false;
 if(wasRecorded)display();''')
change(' display();playing=true;panel();report(true);origin=time;epoch=performance.now();',' display();playing=true;panel();report(true);if(!embedded&&projection())return;origin=time;epoch=performance.now();')
change('This TeXCast scene works offline.', 'Playback uses the original silent recording when supported. Pause to open the corresponding TeXCast frame. The clocks continue live when the recording ends. This TeXCast scene works offline.')
change('Offline controls for the native TeXCast time track. No video decoding here.', 'Offline recorded take and live TeXCast controls.')
dest.write_text(s)
print(dest,dest.stat().st_size)
