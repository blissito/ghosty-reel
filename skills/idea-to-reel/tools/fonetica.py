# Escribe letra por letra lo que suena (CTC sin modelo de lenguaje): python tools/fonetica.py voz.wav …
import sys,subprocess,numpy as np,torch
from transformers import Wav2Vec2ForCTC,Wav2Vec2Processor
torch.set_num_threads(2); M='jonatasgrosman/wav2vec2-large-xlsr-53-spanish'; P=Wav2Vec2Processor.from_pretrained(M); m=Wav2Vec2ForCTC.from_pretrained(M).eval()
for p in sys.argv[1:]:
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32).copy()
    with torch.no_grad(): L=m(P(x,sampling_rate=16000,return_tensors='pt').input_values).logits[0]
    pr=L.softmax(-1); ids=pr.argmax(-1).tolist(); o=P.tokenizer.decode(ids,output_word_offsets=True); print('\n##',p); r=len(x)/16000/len(ids)
    print(' '.join(f"{w['word']}[{w['start_offset']*r:.2f}]" for w in o.word_offsets))
    vc=P.tokenizer.get_vocab(); vow=[vc[c] for c in 'aeiou']; low=[]
    for w in o.word_offsets: # vocales dudosas
        for t in range(w['start_offset'],w['end_offset']):
            if ids[t] in vow and pr[t,ids[t]]<.8: q=pr[t].topk(2); low.append(f"{w['word']}@{t*r:.2f}:"+'/'.join(f"{P.tokenizer.convert_ids_to_tokens(int(i))}{v:.2f}" for v,i in zip(q.values,q.indices)))
    print('dudas',low)
