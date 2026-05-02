/* Interactive product mockup used inside the hero.
 * Renders a "Liquidación · Marzo 2026" detail panel with
 * settlement lines + a payment verification flow.
 */
const { useState } = React;

function ProductMock({ accentHue = 155 }) {
  const [tab, setTab] = useState('liquidacion');
  const [reviewing, setReviewing] = useState(null); // unit id
  const [verified, setVerified] = useState({ '3A': true, '5C': false, '2B': false, 'PB': true });

  const lines = [
    { unit: 'PB',  owner: 'Aguirre, M.',        coef: 4.20, amount: 38_640 },
    { unit: '2B',  owner: 'Benítez, R.',        coef: 6.80, amount: 62_560 },
    { unit: '3A',  owner: 'Cámara, J.',         coef: 7.10, amount: 65_320 },
    { unit: '5C',  owner: 'Di Pietro, L.',      coef: 5.40, amount: 49_680 },
    { unit: '6A',  owner: 'Echagüe, P.',        coef: 7.10, amount: 65_320 },
  ];
  const total = lines.reduce((s,l)=>s+l.amount,0);

  const Badge = ({ status }) => {
    const map = {
      verified:  { bg:'var(--accent-tint)', fg:'var(--accent-ink)', dot:'var(--accent)', t:'Verificado' },
      pending:   { bg:'var(--warn-tint)',   fg:'oklch(0.42 0.10 80)', dot:'var(--warn)', t:'En revisión' },
      none:      { bg:'var(--bg-2)',        fg:'var(--ink-3)',      dot:'var(--rule-strong)', t:'Pendiente' },
    }[status];
    return (
      <span style={{
        display:'inline-flex', alignItems:'center', gap:6,
        padding:'3px 8px 3px 7px', borderRadius:999,
        background: map.bg, color: map.fg,
        font:'500 11px/1 "Geist", sans-serif',
        whiteSpace:'nowrap',
      }}>
        <span style={{width:6,height:6,borderRadius:99,background:map.dot}} />
        {map.t}
      </span>
    );
  };

  const statusOf = (u) => verified[u] === true ? 'verified' : verified[u] === 'pending' ? 'pending' : 'none';

  const fmt = (n) => '$\u00a0' + n.toLocaleString('es-AR');

  return (
    <div style={{
      background:'var(--paper)',
      border:'1px solid var(--rule)',
      borderRadius:14,
      boxShadow:'var(--shadow)',
      overflow:'hidden',
      width:'100%',
      fontFamily:'Geist, sans-serif',
    }}>
      {/* Window chrome */}
      <div style={{
        display:'flex', alignItems:'center', justifyContent:'space-between',
        padding:'10px 14px', borderBottom:'1px solid var(--rule)',
        background:'var(--bg-2)',
      }}>
        <div style={{display:'flex', gap:6}}>
          <span style={{width:10,height:10,borderRadius:99,background:'var(--rule-strong)'}} />
          <span style={{width:10,height:10,borderRadius:99,background:'var(--rule-strong)'}} />
          <span style={{width:10,height:10,borderRadius:99,background:'var(--rule-strong)'}} />
        </div>
        <div className="mono" style={{fontSize:11, color:'var(--ink-3)'}}>
          expensasclaras.app / liquidaciones / 2026-03
        </div>
        <div style={{width:36}} />
      </div>

      {/* Tabs */}
      <div style={{display:'flex', borderBottom:'1px solid var(--rule)', background:'var(--paper)'}}>
        {[
          ['liquidacion','Liquidación'],
          ['gastos','Gastos del período'],
          ['comprobantes','Comprobantes'],
        ].map(([id,label]) => (
          <button key={id} onClick={()=>setTab(id)} style={{
            flex:1, padding:'12px 16px', border:'none',
            background: tab===id ? 'var(--paper)' : 'transparent',
            color: tab===id ? 'var(--ink)' : 'var(--ink-3)',
            borderBottom: tab===id ? '2px solid var(--accent)' : '2px solid transparent',
            font:'500 13px/1 "Geist", sans-serif', cursor:'pointer',
            textAlign:'left',
          }}>
            {label}
          </button>
        ))}
      </div>

      {/* Header strip */}
      <div style={{display:'grid', gridTemplateColumns:'1.5fr 1fr 1fr 1fr', gap:0, borderBottom:'1px solid var(--rule)'}}>
        <div style={{padding:'14px 16px'}}>
          <div className="label">Período</div>
          <div className="serif" style={{fontSize:22, marginTop:4}}>Marzo 2026</div>
        </div>
        <div style={{padding:'14px 16px', borderLeft:'1px solid var(--rule)'}}>
          <div className="label">Total liquidado</div>
          <div className="mono" style={{fontSize:18, marginTop:6}}>{fmt(total)}</div>
        </div>
        <div style={{padding:'14px 16px', borderLeft:'1px solid var(--rule)'}}>
          <div className="label">Gastos</div>
          <div className="mono" style={{fontSize:18, marginTop:6}}>27 <span style={{color:'var(--ink-3)', fontSize:12}}>/ todos con comprobante</span></div>
        </div>
        <div style={{padding:'14px 16px', borderLeft:'1px solid var(--rule)'}}>
          <div className="label">Estado</div>
          <div style={{marginTop:6, display:'inline-flex', alignItems:'center', gap:6}}>
            <span style={{width:8,height:8,borderRadius:99,background:'var(--accent)'}} />
            <span style={{fontSize:14, fontWeight:500}}>Cerrada · inmutable</span>
          </div>
        </div>
      </div>

      {/* Table */}
      <div style={{padding:'4px 0'}}>
        <div style={{
          display:'grid', gridTemplateColumns:'56px 1fr 80px 1fr 130px 110px',
          padding:'10px 16px', gap:12,
          color:'var(--ink-3)',
        }} className="label">
          <div>Unidad</div>
          <div>Propietario</div>
          <div style={{textAlign:'right'}}>Coef.</div>
          <div style={{textAlign:'right'}}>Monto</div>
          <div>Pago</div>
          <div></div>
        </div>
        {lines.map((l,i) => (
          <div key={l.unit} style={{
            display:'grid', gridTemplateColumns:'56px 1fr 80px 1fr 130px 110px',
            padding:'12px 16px', gap:12, alignItems:'center',
            borderTop:'1px solid var(--rule)',
            background: reviewing === l.unit ? 'var(--accent-tint)' : 'transparent',
            transition:'background 160ms',
          }}>
            <div className="mono" style={{fontSize:13}}>{l.unit}</div>
            <div style={{fontSize:14}}>{l.owner}</div>
            <div className="mono" style={{textAlign:'right', fontSize:13, color:'var(--ink-2)'}}>{l.coef.toFixed(2)}%</div>
            <div className="mono" style={{textAlign:'right', fontSize:14}}>{fmt(l.amount)}</div>
            <div><Badge status={statusOf(l.unit)} /></div>
            <div style={{textAlign:'right'}}>
              {statusOf(l.unit) === 'pending' ? (
                <button onClick={()=>{
                  setReviewing(l.unit);
                  setTimeout(()=> {
                    setVerified(v => ({...v, [l.unit]: true}));
                    setReviewing(null);
                  }, 900);
                }} style={{
                  border:'1px solid var(--rule-strong)', background:'var(--paper)',
                  borderRadius:99, padding:'5px 10px', font:'500 12px/1 Geist',
                  cursor:'pointer', color:'var(--ink)',
                }}>Revisar →</button>
              ) : statusOf(l.unit) === 'verified' ? (
                <span className="mono" style={{fontSize:11, color:'var(--ink-3)'}}>OK · 26/03</span>
              ) : (
                <button onClick={()=>setVerified(v=>({...v, [l.unit]:'pending'}))} style={{
                  border:'1px dashed var(--rule-strong)', background:'transparent',
                  borderRadius:99, padding:'5px 10px', font:'500 12px/1 Geist',
                  cursor:'pointer', color:'var(--ink-3)',
                }}>Subir</button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Footer ledger */}
      <div style={{
        display:'flex', justifyContent:'space-between', alignItems:'center',
        padding:'12px 16px', borderTop:'1px solid var(--rule)',
        background:'var(--bg-2)',
      }}>
        <div className="mono" style={{fontSize:11, color:'var(--ink-3)'}}>
          ID 2026-03 · firmado · {new Date().toISOString().slice(0,10)}
        </div>
        <div style={{display:'flex', gap:8, alignItems:'center'}}>
          <span className="label">Suma de coeficientes</span>
          <span className="mono" style={{fontSize:13}}>30.60% / 100.00%</span>
        </div>
      </div>
    </div>
  );
}

window.ProductMock = ProductMock;
