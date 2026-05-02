/* Expensas Claras — Landing Page
 * Editorial / ledger aesthetic. Spanish (rioplatense).
 * Composes: Nav, Hero, LogosMarquee, Problem, How, Roles, Features, Pricing, FAQ, CTA, Footer.
 */
const { useState, useEffect, useRef } = React;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "accentHue": 155,
  "dark": false,
  "heroVariant": "ledger",
  "showMarquee": true
}/*EDITMODE-END*/;

/* ---------------- atoms ---------------- */

const Logo = ({ size = 22 }) => (
  <span style={{display:'inline-flex', alignItems:'center', gap:8}}>
    <span style={{
      width:size, height:size, borderRadius:6,
      background:'var(--ink)', position:'relative',
      display:'inline-flex', alignItems:'center', justifyContent:'center',
    }}>
      <span style={{
        width:size*0.5, height:size*0.5, borderRadius:2,
        background:'var(--accent)',
        transform:'rotate(45deg)',
      }} />
    </span>
    <span className="serif" style={{fontSize:18, fontWeight:500, letterSpacing:'-0.01em'}}>
      Expensas Claras
    </span>
  </span>
);

const Pill = ({ children, dot }) => (
  <span className="mono" style={{
    display:'inline-flex', alignItems:'center', gap:8,
    padding:'5px 11px 5px 9px', borderRadius:999,
    border:'1px solid var(--rule-strong)',
    fontSize:11, letterSpacing:'0.04em',
    color:'var(--ink-2)', background:'var(--paper)',
  }}>
    {dot && <span style={{width:6,height:6,borderRadius:99,background:'var(--accent)'}} />}
    {children}
  </span>
);

const SectionLabel = ({ index, title }) => (
  <div style={{
    display:'flex', gap:14, alignItems:'baseline',
    paddingBottom:14, marginBottom:28,
    borderBottom:'1px solid var(--rule)',
  }}>
    <span className="mono" style={{fontSize:11, color:'var(--ink-3)', letterSpacing:'0.06em'}}>
      § {index}
    </span>
    <span className="label">{title}</span>
  </div>
);

/* ---------------- nav ---------------- */

function Nav({ onToggleDark, dark }) {
  return (
    <header style={{
      position:'sticky', top:0, zIndex:50,
      background:'color-mix(in oklch, var(--bg) 88%, transparent)',
      backdropFilter:'saturate(140%) blur(10px)',
      borderBottom:'1px solid var(--rule)',
    }}>
      <div className="container" style={{
        display:'flex', alignItems:'center', justifyContent:'space-between',
        height:64,
      }}>
        <Logo />
        <nav style={{display:'flex', gap:28, alignItems:'center'}}>
          {['Producto','Cómo funciona','Precios','Preguntas'].map((t,i)=>(
            <a key={i} className="link mono" href={'#s'+i} style={{
              fontSize:12, color:'var(--ink-2)', letterSpacing:'0.04em',
              textTransform:'uppercase', textDecoration:'none',
              backgroundImage:'none',
            }}>
              {t}
            </a>
          ))}
        </nav>
        <div style={{display:'flex', gap:10, alignItems:'center'}}>
          <button onClick={onToggleDark} className="mono" style={{
            background:'transparent', border:'1px solid var(--rule-strong)',
            borderRadius:99, padding:'7px 12px', fontSize:11,
            color:'var(--ink-2)', cursor:'pointer', letterSpacing:'0.04em',
          }}>
            {dark ? '☀  Claro' : '☾  Oscuro'}
          </button>
          <a className="btn btn-ghost" href="#login">Ingresar</a>
          <a className="btn btn-primary" href="#cta">
            Empezar gratis →
          </a>
        </div>
      </div>
    </header>
  );
}

/* ---------------- hero ---------------- */

function Hero({ variant = 'ledger' }) {
  const headlines = {
    ledger: {
      eyebrow: 'Software de expensas para consorcios',
      title: <>Cada peso,<br/><em className="serif" style={{fontStyle:'italic', color:'var(--accent-ink)'}}>con su comprobante.</em></>,
      sub: 'Expensas Claras es la app donde el administrador rinde cuentas y los propietarios auditan. Sin facturas, no se computa. Tan simple como debería haber sido siempre.',
    },
    direct: {
      eyebrow: 'Transparencia para tu edificio',
      title: <>Que tu consorcio<br/>te <em className="serif" style={{fontStyle:'italic', color:'var(--accent-ink)'}}>crea las cuentas.</em></>,
      sub: 'Cargá el gasto, adjuntá el comprobante y listo: liquidación automática, propietarios al día y un historial que no se borra ni se discute.',
    },
    bold: {
      eyebrow: 'Adiós planilla de Excel',
      title: <>Se acabaron las<br/><em className="serif" style={{fontStyle:'italic', color:'var(--accent-ink)'}}>expensas oscuras.</em></>,
      sub: 'Toda carga lleva foto o PDF. Toda liquidación queda firmada. Todo propietario ve hasta el último peso. La administración se vuelve auditable de fábrica.',
    },
  }[variant];

  return (
    <section style={{position:'relative', padding:'72px 0 56px'}}>
      <div className="container" style={{
        display:'grid', gridTemplateColumns:'1.1fr 1fr', gap:56, alignItems:'center',
      }}>
        <div className="fade-up">
          <div style={{display:'flex', gap:8, marginBottom:28}}>
            <Pill dot>v1.0 · Disponible en iOS, Android y web</Pill>
          </div>
          <div className="label" style={{marginBottom:14}}>{headlines.eyebrow}</div>
          <h1 className="serif" style={{
            fontSize:'clamp(44px, 6vw, 84px)', lineHeight:0.98,
            margin:'0 0 28px', fontWeight:400, letterSpacing:'-0.025em',
            textWrap:'balance',
          }}>
            {headlines.title}
          </h1>
          <p style={{
            fontSize:18, lineHeight:1.55, color:'var(--ink-2)',
            maxWidth:520, margin:'0 0 32px',
          }}>
            {headlines.sub}
          </p>
          <div style={{display:'flex', gap:12, alignItems:'center', flexWrap:'wrap'}}>
            <a className="btn btn-primary" href="#cta">Crear mi consorcio →</a>
            <a className="btn btn-ghost" href="#demo">Ver demo (2 min)</a>
            <span className="mono" style={{fontSize:11, color:'var(--ink-3)', marginLeft:6}}>
              Sin tarjeta · 30 días gratis · Migrá tus periodos viejos
            </span>
          </div>

          <div style={{
            display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:0,
            marginTop:48, paddingTop:24, borderTop:'1px solid var(--rule)',
          }}>
            {[
              ['100%','de gastos con comprobante adjunto'],
              ['0','planillas que se rompan a fin de mes'],
              ['1 click','para cerrar la liquidación'],
            ].map(([n,t],i)=>(
              <div key={i} style={{
                paddingLeft: i===0?0:20,
                borderLeft: i===0 ? 'none' : '1px solid var(--rule)',
              }}>
                <div className="serif" style={{fontSize:32, lineHeight:1, fontWeight:500}}>{n}</div>
                <div style={{fontSize:12, color:'var(--ink-3)', marginTop:8, lineHeight:1.4}}>{t}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{position:'relative'}} className="fade-up">
          <div style={{
            position:'absolute', inset:'-40px -20px',
            background:'radial-gradient(60% 60% at 70% 30%, var(--accent-tint), transparent 70%)',
            opacity:0.6, pointerEvents:'none', zIndex:0,
          }} />
          <div style={{position:'relative', zIndex:1}}>
            <ProductMock />
            <div style={{
              position:'absolute', right:-18, top:-22,
              transform:'rotate(4deg)',
              background:'var(--paper)', border:'1px solid var(--rule)',
              borderRadius:8, padding:'10px 14px', boxShadow:'var(--shadow)',
              maxWidth:230,
            }}>
              <div className="label" style={{marginBottom:4}}>Comprobante adjunto</div>
              <div className="serif" style={{fontSize:14, lineHeight:1.3}}>
                <em>"Edenor · Marzo 2026"</em>
              </div>
              <div className="mono" style={{fontSize:11, color:'var(--ink-3)', marginTop:4}}>
                fct_A 0001-00284192 · $128.450,00
              </div>
            </div>
            <div style={{
              position:'absolute', left:-26, bottom:-18,
              transform:'rotate(-3deg)',
              background:'var(--accent)', color:'white',
              borderRadius:99, padding:'8px 14px',
              fontFamily:'JetBrains Mono', fontSize:11, letterSpacing:'0.04em',
              boxShadow:'0 8px 20px -8px var(--accent)',
            }}>
              ✓  pago verificado
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- marquee ---------------- */

function Marquee() {
  const items = [
    'Comprobante obligatorio',
    'Liquidación por coeficiente',
    'Auditoría de propietarios',
    'Reenvío automático a inquilinos',
    'Notificaciones push',
    'Ajustes con trazabilidad',
    'Historial inmutable',
    'Multi-administrador',
    'Exportable a PDF y Excel',
    'OCR de facturas (próximamente)',
  ];
  const row = [...items, ...items];
  return (
    <div className="rule rule-b marquee-mask" style={{padding:'18px 0', background:'var(--bg-2)'}}>
      <div className="marquee-track">
        {row.map((t,i)=>(
          <span key={i} className="mono" style={{
            fontSize:13, color:'var(--ink-2)', display:'inline-flex', gap:14, alignItems:'center',
          }}>
            <span style={{
              width:6, height:6, borderRadius:99, background:'var(--accent)',
            }}/>
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------------- problem ---------------- */

function Problem() {
  const before = [
    { t:'"¿Y este gasto qué fue?"', s:'Discusiones de WhatsApp interminables sin nadie que pueda probar nada.' },
    { t:'Excel que muere a fin de mes', s:'Una fila mal copiada y la liquidación se hace tres veces.' },
    { t:'Comprobantes en una caja', s:'Si los pedís, llegan en JPG, faxeados, o no llegan.' },
    { t:'Mora a ojo', s:'Nadie sabe quién pagó. El admin lo sabe pero "no lo encuentra".' },
  ];
  const after = [
    { t:'Cada gasto, con su factura', s:'Si no hay comprobante, no se carga. Sin excepción.' },
    { t:'Liquidación que se firma sola', s:'Cierre con un click, snapshot del coeficiente, queda en piedra.' },
    { t:'Propietarios que auditan', s:'Acceso de solo lectura a todo. Cualquier número se rastrea hasta su PDF.' },
    { t:'Pagos verificados', s:'Subís el comprobante de tu pago. El admin lo aprueba o lo rechaza con motivo.' },
  ];

  return (
    <section id="s0" style={{padding:'96px 0', background:'var(--bg)'}}>
      <div className="container">
        <SectionLabel index="01" title="El problema · La solución" />
        <div style={{
          display:'grid', gridTemplateColumns:'1fr 1fr', gap:48, marginBottom:24,
        }}>
          <div>
            <h2 className="serif" style={{
              fontSize:'clamp(32px, 4vw, 52px)', lineHeight:1.05, margin:0,
              fontWeight:400, letterSpacing:'-0.02em', textWrap:'balance',
            }}>
              Administrar un consorcio<br/>
              <em style={{color:'var(--ink-3)'}}>no debería ser un acto de fe.</em>
            </h2>
          </div>
          <div>
            <p style={{fontSize:17, lineHeight:1.55, color:'var(--ink-2)', margin:0, maxWidth:480}}>
              Durante décadas, el propietario tuvo dos opciones: confiar en el administrador, o fundirse pidiendo papeles.
              Expensas Claras hace innecesaria esa decisión.
            </p>
          </div>
        </div>

        <div style={{
          display:'grid', gridTemplateColumns:'1fr 1fr', gap:0,
          border:'1px solid var(--rule)', borderRadius:14, overflow:'hidden',
          background:'var(--paper)',
        }}>
          <div style={{padding:'28px 32px', borderRight:'1px solid var(--rule)', background:'var(--bg-2)'}}>
            <div className="label" style={{marginBottom:18, color:'var(--bad)'}}>Antes</div>
            <ul style={{listStyle:'none', padding:0, margin:0, display:'flex', flexDirection:'column', gap:18}}>
              {before.map((b,i)=>(
                <li key={i} style={{display:'flex', gap:14, alignItems:'baseline'}}>
                  <span className="mono" style={{fontSize:11, color:'var(--ink-3)', minWidth:24}}>0{i+1}</span>
                  <div>
                    <div className="serif" style={{fontSize:18, fontWeight:500, color:'var(--ink-2)'}}>{b.t}</div>
                    <div style={{fontSize:13, color:'var(--ink-3)', marginTop:2}}>{b.s}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div style={{padding:'28px 32px'}}>
            <div className="label" style={{marginBottom:18, color:'var(--accent-ink)'}}>Con Expensas Claras</div>
            <ul style={{listStyle:'none', padding:0, margin:0, display:'flex', flexDirection:'column', gap:18}}>
              {after.map((b,i)=>(
                <li key={i} style={{display:'flex', gap:14, alignItems:'baseline'}}>
                  <span className="mono" style={{fontSize:11, color:'var(--accent)', minWidth:24}}>0{i+1}</span>
                  <div>
                    <div className="serif" style={{fontSize:18, fontWeight:500}}>{b.t}</div>
                    <div style={{fontSize:13, color:'var(--ink-2)', marginTop:2}}>{b.s}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- how it works ---------------- */

function HowItWorks() {
  const steps = [
    {
      n:'01',
      t:'El admin carga el gasto.',
      s:'Proveedor con autocomplete, monto con/sin IVA, foto o PDF de la factura. Sin comprobante, no hay carga.',
      tag:'admin',
    },
    {
      n:'02',
      t:'La app reparte por coeficiente.',
      s:'Se calcula automáticamente lo que le toca a cada unidad. Overrides manuales si hace falta, snapshot del valor al momento de cerrar.',
      tag:'sistema',
    },
    {
      n:'03',
      t:'Los propietarios reciben todo.',
      s:'Push, email y reenvío automático a inquilinos. Cada peso del total tiene su PDF a un click.',
      tag:'propietarios',
    },
    {
      n:'04',
      t:'Pagás y subís tu comprobante.',
      s:'El propietario sube su transferencia. El admin verifica o rechaza con motivo. La mora deja de ser un misterio.',
      tag:'todos',
    },
  ];

  return (
    <section id="s1" style={{padding:'96px 0', background:'var(--bg-2)', borderTop:'1px solid var(--rule)', borderBottom:'1px solid var(--rule)'}}>
      <div className="container">
        <SectionLabel index="02" title="Cómo funciona" />
        <div style={{
          display:'grid', gridTemplateColumns:'1fr 1fr', gap:48, marginBottom:48, alignItems:'baseline',
        }}>
          <h2 className="serif" style={{
            fontSize:'clamp(32px, 4vw, 52px)', lineHeight:1.05, margin:0,
            fontWeight:400, letterSpacing:'-0.02em', textWrap:'balance',
          }}>
            Un mes en cuatro<br/>
            <em>movimientos.</em>
          </h2>
          <p style={{fontSize:17, lineHeight:1.55, color:'var(--ink-2)', margin:0, maxWidth:480}}>
            Pensado para que el administrador trabaje menos y el propietario entienda más. La rendición no es un evento anual: ocurre cada vez que se carga algo.
          </p>
        </div>

        <div style={{
          display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:0,
          background:'var(--paper)', border:'1px solid var(--rule)', borderRadius:14, overflow:'hidden',
        }}>
          {steps.map((st, i) => (
            <div key={i} style={{
              padding:'28px 24px',
              borderLeft: i === 0 ? 'none' : '1px solid var(--rule)',
              display:'flex', flexDirection:'column', gap:16,
              minHeight:300,
            }}>
              <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                <span className="serif" style={{fontSize:46, fontWeight:300, color:'var(--accent)', lineHeight:1}}>
                  {st.n}
                </span>
                <span className="mono" style={{fontSize:10, padding:'4px 8px', border:'1px solid var(--rule-strong)', borderRadius:99, color:'var(--ink-3)'}}>
                  {st.tag}
                </span>
              </div>
              <div className="serif" style={{fontSize:22, lineHeight:1.15, fontWeight:500, letterSpacing:'-0.01em'}}>
                {st.t}
              </div>
              <div style={{fontSize:14, color:'var(--ink-2)', lineHeight:1.5}}>
                {st.s}
              </div>
              <div style={{flex:1}} />
              <div style={{height:4, background:'var(--accent)', width: `${(i+1)*25}%`, transition:'width .4s'}} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- roles ---------------- */

function Roles() {
  return (
    <section style={{padding:'96px 0', background:'var(--bg)'}}>
      <div className="container">
        <SectionLabel index="03" title="Pensado para los dos lados" />
        <div style={{
          display:'grid', gridTemplateColumns:'1fr 1fr', gap:24,
        }}>
          {[
            {
              role:'Administrador',
              tag:'Más control. Menos planillas.',
              points:[
                'Carga rápida con autocomplete de proveedores',
                'Liquidación automática por coeficiente, overrides cuando hacen falta',
                'Cierre inmutable con trazabilidad de quién cargó qué',
                'Bandeja de pagos a verificar',
                'Notificaciones masivas en un click',
                'Multi-admin: gestioná con tu equipo',
              ],
            },
            {
              role:'Propietario',
              tag:'Auditá sin pedir favores.',
              points:[
                'Dashboard con evolución del último año',
                'Cada renglón abre el PDF original',
                'Subí el comprobante de tu pago desde el celular',
                'Reenvío automático del resumen a tu inquilino',
                'Historial de liquidaciones siempre disponible',
                'Notificaciones cuando hay novedades',
              ],
            },
          ].map((r, i) => (
            <div key={i} style={{
              background:'var(--paper)', border:'1px solid var(--rule)', borderRadius:14,
              padding:'32px 32px 24px', position:'relative', overflow:'hidden',
            }}>
              <div className="label" style={{marginBottom:8, color: i===0 ? 'var(--accent-ink)':'var(--ink-3)'}}>
                Para el {r.role.toLowerCase()}
              </div>
              <div className="serif" style={{
                fontSize:34, lineHeight:1.05, margin:'0 0 8px',
                fontWeight:400, letterSpacing:'-0.02em',
              }}>
                {r.tag}
              </div>
              <ul style={{listStyle:'none', padding:0, margin:'24px 0 0', display:'flex', flexDirection:'column', gap:0}}>
                {r.points.map((p, k) => (
                  <li key={k} style={{
                    padding:'14px 0', borderTop:'1px solid var(--rule)',
                    display:'flex', alignItems:'baseline', gap:14,
                  }}>
                    <span className="mono" style={{fontSize:10, color:'var(--ink-3)', minWidth:20}}>0{k+1}</span>
                    <span style={{fontSize:15, color:'var(--ink)'}}>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- features grid ---------------- */

function Features() {
  const items = [
    {
      t:'Comprobante obligatorio',
      s:'Foto desde la cámara o PDF. El gasto no existe hasta que tiene su respaldo.',
      visual:'receipt',
    },
    {
      t:'OCR de facturas',
      s:'Próximamente: la app pre-completa el formulario con los datos de la factura. Vos confirmás.',
      visual:'ocr',
    },
    {
      t:'Reenvío a inquilinos',
      s:'Configurás los emails una vez y la liquidación les llega automática cada mes.',
      visual:'forward',
    },
    {
      t:'Ajustes que no rompen el pasado',
      s:'¿Error en un periodo cerrado? Se crea una nota de crédito/débito que se aplica en el siguiente. Trazabilidad total.',
      visual:'adjust',
    },
    {
      t:'Verificación de pagos',
      s:'El propietario sube su transferencia. Vos la aprobás o la rechazás con motivo. El estado queda público para el consorcio.',
      visual:'verify',
    },
    {
      t:'Notificaciones que llegan',
      s:'Push en el celular y email con resumen. Sin grupos de WhatsApp con 47 personas.',
      visual:'notif',
    },
  ];

  const Visual = ({ kind }) => {
    const base = { width:'100%', height:120, borderRadius:8, marginBottom:18, position:'relative', overflow:'hidden' };
    if (kind === 'receipt') return (
      <div style={{...base, background:'var(--bg-2)', display:'flex', alignItems:'center', justifyContent:'center'}}>
        <div style={{
          width:78, background:'var(--paper)', border:'1px solid var(--rule)',
          padding:'10px 8px 18px', boxShadow:'var(--shadow)',
        }} className="receipt-edge">
          <div className="mono" style={{fontSize:8, textAlign:'center', color:'var(--ink-3)'}}>FACTURA A</div>
          <div style={{height:1, background:'var(--rule)', margin:'4px 0'}} />
          <div style={{height:3, background:'var(--rule)', margin:'2px 0', width:'70%'}} />
          <div style={{height:3, background:'var(--rule)', margin:'2px 0'}} />
          <div style={{height:3, background:'var(--rule)', margin:'2px 0', width:'50%'}} />
          <div style={{height:1, background:'var(--rule)', margin:'4px 0'}} />
          <div className="mono" style={{fontSize:9, textAlign:'right', color:'var(--ink)'}}>$128.450</div>
        </div>
      </div>
    );
    if (kind === 'ocr') return (
      <div style={{...base, background:'var(--bg-2)', padding:14, display:'flex', flexDirection:'column', gap:6}}>
        <div className="mono" style={{fontSize:10, color:'var(--ink-3)'}}>extraído →</div>
        {['CUIT 30-12345-6','TOTAL $128.450,00','FECHA 18/03/2026'].map((t,i)=>(
          <div key={i} className="mono" style={{
            fontSize:11, padding:'3px 8px', background:'var(--paper)',
            border:'1px solid var(--rule)', borderRadius:4, width:'fit-content',
            color:'var(--accent-ink)',
          }}>{t}</div>
        ))}
      </div>
    );
    if (kind === 'forward') return (
      <div style={{...base, background:'var(--bg-2)', display:'flex', alignItems:'center', padding:'0 18px'}}>
        <div className="mono" style={{fontSize:11, color:'var(--ink-2)'}}>admin@…</div>
        <div style={{flex:1, position:'relative', height:1, background:'var(--rule)', margin:'0 12px'}}>
          <span style={{
            position:'absolute', top:-4, right:0, width:8, height:8,
            borderRight:'1px solid var(--ink-2)', borderTop:'1px solid var(--ink-2)',
            transform:'rotate(45deg)',
          }}/>
        </div>
        <div style={{display:'flex', flexDirection:'column', gap:4}}>
          <span className="mono" style={{fontSize:10, color:'var(--ink-2)'}}>juan@inquilino</span>
          <span className="mono" style={{fontSize:10, color:'var(--ink-2)'}}>maria@…</span>
        </div>
      </div>
    );
    if (kind === 'adjust') return (
      <div style={{...base, background:'var(--bg-2)', padding:14}}>
        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8}}>
          <span className="mono" style={{fontSize:10, color:'var(--ink-3)'}}>2026-02 (cerrado)</span>
          <span className="mono" style={{fontSize:10, color:'var(--ink-3)'}}>—</span>
          <span className="mono" style={{fontSize:10, color:'var(--accent)'}}>2026-03 (abierto)</span>
        </div>
        <div style={{
          background:'var(--paper)', border:'1px solid var(--rule)', borderRadius:6,
          padding:'8px 10px', fontSize:11,
        }}>
          <div className="mono" style={{color:'var(--ink-3)', fontSize:10}}>NC-0044 · ajuste</div>
          <div style={{display:'flex', justifyContent:'space-between', marginTop:4}}>
            <span>Aplicado a 3°A</span>
            <span className="mono" style={{color:'var(--accent-ink)'}}>−$ 4.820,00</span>
          </div>
        </div>
      </div>
    );
    if (kind === 'verify') return (
      <div style={{...base, background:'var(--bg-2)', padding:14, display:'flex', flexDirection:'column', gap:6}}>
        <div style={{
          background:'var(--paper)', border:'1px solid var(--rule)',
          padding:'6px 10px', borderRadius:99, fontSize:11,
          display:'flex', justifyContent:'space-between', alignItems:'center',
        }}>
          <span>Transferencia · 3°A</span>
          <span className="mono" style={{color:'var(--accent-ink)'}}>✓ Verificado</span>
        </div>
        <div style={{
          background:'var(--paper)', border:'1px solid var(--rule)',
          padding:'6px 10px', borderRadius:99, fontSize:11,
          display:'flex', justifyContent:'space-between', alignItems:'center',
        }}>
          <span>Transferencia · 5°C</span>
          <span className="mono" style={{color:'oklch(0.42 0.10 80)'}}>⏱ En revisión</span>
        </div>
        <div style={{
          background:'var(--paper)', border:'1px solid var(--rule)',
          padding:'6px 10px', borderRadius:99, fontSize:11,
          display:'flex', justifyContent:'space-between', alignItems:'center',
        }}>
          <span>Transferencia · 6°A</span>
          <span className="mono" style={{color:'var(--bad)'}}>✕ Rechazado</span>
        </div>
      </div>
    );
    if (kind === 'notif') return (
      <div style={{...base, background:'var(--bg-2)', padding:14, display:'flex', flexDirection:'column', justifyContent:'center', gap:8}}>
        <div style={{
          background:'var(--paper)', border:'1px solid var(--rule)',
          padding:'10px 12px', borderRadius:10, boxShadow:'var(--shadow)',
        }}>
          <div className="mono" style={{fontSize:9, color:'var(--ink-3)', textTransform:'uppercase', letterSpacing:'0.06em'}}>
            Expensas Claras · ahora
          </div>
          <div style={{fontSize:12, marginTop:3}}>
            Tu liquidación de marzo está disponible.
          </div>
        </div>
      </div>
    );
    return null;
  };

  return (
    <section id="s2" style={{padding:'96px 0', background:'var(--bg-2)', borderTop:'1px solid var(--rule)', borderBottom:'1px solid var(--rule)'}}>
      <div className="container">
        <SectionLabel index="04" title="Funcionalidades" />
        <div style={{
          display:'grid', gridTemplateColumns:'1fr 1fr', gap:48, marginBottom:48, alignItems:'baseline',
        }}>
          <h2 className="serif" style={{
            fontSize:'clamp(32px, 4vw, 52px)', lineHeight:1.05, margin:0,
            fontWeight:400, letterSpacing:'-0.02em', textWrap:'balance',
          }}>
            Cosas que sólo tiene<br/>
            <em>Expensas Claras.</em>
          </h2>
          <p style={{fontSize:17, lineHeight:1.55, color:'var(--ink-2)', margin:0, maxWidth:480}}>
            No es otro Excel con tema oscuro. Cada feature está pensada alrededor de una idea: que ningún número del consorcio quede sin defender.
          </p>
        </div>

        <div style={{
          display:'grid', gridTemplateColumns:'repeat(3, 1fr)', gap:0,
          background:'var(--paper)', border:'1px solid var(--rule)', borderRadius:14, overflow:'hidden',
        }}>
          {items.map((it,i)=>(
            <div key={i} style={{
              padding:24,
              borderLeft: i % 3 === 0 ? 'none' : '1px solid var(--rule)',
              borderTop: i >= 3 ? '1px solid var(--rule)' : 'none',
            }}>
              <Visual kind={it.visual} />
              <div className="serif" style={{fontSize:22, fontWeight:500, letterSpacing:'-0.01em', marginBottom:8}}>
                {it.t}
              </div>
              <div style={{fontSize:13.5, color:'var(--ink-2)', lineHeight:1.5}}>
                {it.s}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- testimonial ---------------- */

function Testimonial() {
  return (
    <section style={{padding:'96px 0', background:'var(--bg)'}}>
      <div className="container" style={{maxWidth:920}}>
        <div className="label" style={{textAlign:'center', marginBottom:32}}>Una historia real (con nombres cambiados)</div>
        <blockquote className="serif" style={{
          margin:0, fontSize:'clamp(28px, 3.4vw, 44px)', lineHeight:1.18,
          letterSpacing:'-0.015em', textWrap:'balance', textAlign:'center',
          fontWeight:400,
        }}>
          “Después de doce años en el consorcio entendí, por primera vez,
          adónde se va cada peso. <em style={{color:'var(--accent-ink)'}}>Y el administrador trabaja menos.</em>
          No sé por qué tardó tanto en existir.”
        </blockquote>
        <div style={{
          display:'flex', alignItems:'center', justifyContent:'center', gap:14,
          marginTop:36,
        }}>
          <div style={{
            width:44, height:44, borderRadius:99,
            background:'var(--accent-tint)',
            display:'flex', alignItems:'center', justifyContent:'center',
            color:'var(--accent-ink)', fontWeight:600,
          }}>SM</div>
          <div>
            <div style={{fontWeight:500}}>Silvia Méndez</div>
            <div className="mono" style={{fontSize:11, color:'var(--ink-3)'}}>
              Propietaria · Edificio Las Heras 2840, CABA
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- pricing ---------------- */

function Pricing() {
  const tiers = [
    {
      name:'Pequeño',
      sub:'Hasta 12 unidades',
      price:'19.900',
      tag:'Por mes, IVA incluido',
      features:[
        'Carga de gastos ilimitada',
        'Liquidación mensual automática',
        'Verificación de pagos',
        'Hasta 2 administradores',
        'Notificaciones email + push',
      ],
      cta:'Empezar',
      featured:false,
    },
    {
      name:'Estándar',
      sub:'Hasta 40 unidades',
      price:'34.900',
      tag:'Por mes, IVA incluido',
      features:[
        'Todo lo del plan Pequeño',
        'Multi-administrador ilimitado',
        'Reenvío automático a inquilinos',
        'Centros de costo y categorías',
        'Soporte prioritario por WhatsApp',
      ],
      cta:'Empezar',
      featured:true,
    },
    {
      name:'Torre',
      sub:'+40 unidades',
      price:'A medida',
      tag:'Hablamos y armamos un plan',
      features:[
        'Todo lo del plan Estándar',
        'Onboarding de tu admin actual',
        'Migración de periodos viejos',
        'OCR de facturas (early access)',
        'SLA y backups firmados',
      ],
      cta:'Hablemos',
      featured:false,
    },
  ];

  return (
    <section id="s2" style={{padding:'96px 0', background:'var(--bg)'}}>
      <div className="container">
        <SectionLabel index="05" title="Precios" />
        <div style={{
          display:'grid', gridTemplateColumns:'1fr 1fr', gap:48, marginBottom:48, alignItems:'baseline',
        }}>
          <h2 className="serif" style={{
            fontSize:'clamp(32px, 4vw, 52px)', lineHeight:1.05, margin:0,
            fontWeight:400, letterSpacing:'-0.02em', textWrap:'balance',
          }}>
            Más barato que<br/><em>una factura de luz.</em>
          </h2>
          <p style={{fontSize:17, lineHeight:1.55, color:'var(--ink-2)', margin:0, maxWidth:480}}>
            Un único cargo mensual. Lo paga el consorcio, no la administración.
            El primer mes es gratis para que lo pruebes con un periodo real.
          </p>
        </div>

        <div style={{display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:16}}>
          {tiers.map((t,i)=>(
            <div key={i} style={{
              background: t.featured ? 'var(--ink)' : 'var(--paper)',
              color: t.featured ? 'var(--bg)' : 'var(--ink)',
              border:'1px solid ' + (t.featured ? 'var(--ink)' : 'var(--rule)'),
              borderRadius:14, padding:'28px 28px 24px',
              position:'relative', overflow:'hidden',
              display:'flex', flexDirection:'column',
            }}>
              {t.featured && (
                <div style={{
                  position:'absolute', top:14, right:14,
                  background:'var(--accent)', color:'white',
                  borderRadius:99, padding:'4px 10px',
                  font:'500 10px/1 JetBrains Mono', letterSpacing:'0.06em',
                }}>RECOMENDADO</div>
              )}
              <div className="label" style={{color: t.featured ? 'oklch(0.78 0.012 80)' : 'var(--ink-3)', marginBottom:6}}>
                Plan
              </div>
              <div className="serif" style={{fontSize:32, fontWeight:400, letterSpacing:'-0.01em'}}>{t.name}</div>
              <div style={{fontSize:13, color: t.featured ? 'oklch(0.78 0.012 80)' : 'var(--ink-3)', marginBottom:24}}>
                {t.sub}
              </div>

              <div style={{display:'flex', alignItems:'baseline', gap:6, marginBottom:6}}>
                {t.price !== 'A medida' && <span className="mono" style={{fontSize:14, opacity:0.7}}>$</span>}
                <span className="serif" style={{fontSize:46, fontWeight:500, letterSpacing:'-0.02em', lineHeight:1}}>
                  {t.price}
                </span>
              </div>
              <div className="mono" style={{fontSize:11, color: t.featured ? 'oklch(0.78 0.012 80)' : 'var(--ink-3)', marginBottom:20}}>
                {t.tag}
              </div>

              <ul style={{listStyle:'none', padding:0, margin:0, display:'flex', flexDirection:'column', gap:0, flex:1}}>
                {t.features.map((f, k) => (
                  <li key={k} style={{
                    padding:'10px 0', borderTop:'1px solid ' + (t.featured ? 'oklch(0.32 0.012 80)' : 'var(--rule)'),
                    fontSize:13.5, display:'flex', gap:10, alignItems:'baseline',
                  }}>
                    <span style={{color:'var(--accent)'}}>✓</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <button style={{
                marginTop:24,
                background: t.featured ? 'var(--accent)' : 'var(--ink)',
                color: t.featured ? 'oklch(0.16 0.01 80)' : 'var(--bg)',
                border:'none', borderRadius:99, padding:'13px 18px',
                font:'500 14px/1 Geist', cursor:'pointer',
              }}>
                {t.cta} →
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- FAQ ---------------- */

function FAQ() {
  const [open, setOpen] = useState(0);
  const items = [
    { q:'¿Reemplaza a mi administrador?', a:'No. Es la herramienta para que tu administrador rinda mejor cuentas. Si vos sos administrador, te ahorra horas de planilla. Si sos propietario, te da acceso a todo.' },
    { q:'¿Qué pasa con los gastos sin factura?', a:'No se cargan. Esa es la regla. Si necesitás justificar algo sin comprobante (caja chica, propinas), se carga como ajuste con descripción, y queda registrado como tal.' },
    { q:'¿Puedo migrar liquidaciones viejas?', a:'Sí. Importamos tus PDFs de los últimos 12 meses para que el historial empiece poblado. Es parte del onboarding del plan Estándar y Torre.' },
    { q:'¿Y los inquilinos?', a:'El propietario puede configurar uno o más mails de reenvío. La liquidación les llega automáticamente cada mes, sin pasar por nadie.' },
    { q:'¿Funciona en celulares?', a:'iOS, Android y web. La carga de gastos está pensada desde el teléfono: sacás la foto del comprobante y completás el formulario en la misma pantalla.' },
    { q:'¿Mis datos están seguros?', a:'Sí. Servidores en Argentina, backups diarios, RLS por consorcio (nadie ve datos de otro edificio), y exportación de todo en cualquier momento. Tus datos son tuyos.' },
  ];
  return (
    <section id="s3" style={{padding:'96px 0', background:'var(--bg-2)', borderTop:'1px solid var(--rule)'}}>
      <div className="container" style={{maxWidth:880}}>
        <SectionLabel index="06" title="Preguntas frecuentes" />
        <h2 className="serif" style={{
          fontSize:'clamp(32px, 4vw, 52px)', lineHeight:1.05, margin:'0 0 48px',
          fontWeight:400, letterSpacing:'-0.02em', textWrap:'balance',
        }}>
          Lo que nos preguntan<br/><em>en cada reunión de consorcio.</em>
        </h2>
        <div style={{borderTop:'1px solid var(--rule)'}}>
          {items.map((it,i)=>{
            const isOpen = open === i;
            return (
              <div key={i} style={{borderBottom:'1px solid var(--rule)'}}>
                <button onClick={()=>setOpen(isOpen ? -1 : i)} style={{
                  width:'100%', textAlign:'left', background:'transparent', border:'none',
                  padding:'22px 0', display:'flex', justifyContent:'space-between', alignItems:'baseline',
                  cursor:'pointer', color:'var(--ink)', gap:24,
                }}>
                  <span style={{display:'flex', gap:18, alignItems:'baseline'}}>
                    <span className="mono" style={{fontSize:11, color:'var(--ink-3)'}}>0{i+1}</span>
                    <span className="serif" style={{fontSize:22, fontWeight:500, letterSpacing:'-0.01em'}}>
                      {it.q}
                    </span>
                  </span>
                  <span className="mono" style={{fontSize:18, color:'var(--ink-3)', transform: isOpen ? 'rotate(45deg)':'none', transition:'transform 200ms'}}>+</span>
                </button>
                <div style={{
                  maxHeight: isOpen ? 200 : 0, overflow:'hidden',
                  transition:'max-height 280ms ease, opacity 200ms',
                  opacity: isOpen ? 1 : 0,
                }}>
                  <div style={{
                    paddingLeft:46, paddingBottom:22, paddingRight:48,
                    fontSize:15, lineHeight:1.6, color:'var(--ink-2)',
                  }}>
                    {it.a}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------------- final CTA ---------------- */

function FinalCTA() {
  return (
    <section id="cta" style={{padding:'96px 0', background:'var(--bg)'}}>
      <div className="container">
        <div style={{
          background:'var(--ink)', color:'var(--bg)', borderRadius:18,
          padding:'64px 56px', position:'relative', overflow:'hidden',
        }}>
          <div style={{
            position:'absolute', inset:0, opacity:0.4,
            background:'radial-gradient(60% 80% at 90% 50%, var(--accent-tint), transparent)',
            pointerEvents:'none',
          }} />
          <div style={{position:'relative', display:'grid', gridTemplateColumns:'1.4fr 1fr', gap:48, alignItems:'center'}}>
            <div>
              <div className="mono" style={{fontSize:11, letterSpacing:'0.08em', textTransform:'uppercase', opacity:0.6, marginBottom:14}}>
                Empezá hoy
              </div>
              <h2 className="serif" style={{
                fontSize:'clamp(36px, 5vw, 64px)', lineHeight:0.98, margin:'0 0 18px',
                fontWeight:400, letterSpacing:'-0.025em',
              }}>
                Tu próxima liquidación,<br/>
                <em style={{color:'var(--accent)'}}>defendible al peso.</em>
              </h2>
              <p style={{fontSize:18, lineHeight:1.5, opacity:0.78, margin:'0 0 28px', maxWidth:520}}>
                Creá tu consorcio en 4 minutos. Cargá un periodo de prueba.
                Si no es la herramienta más clara que usaste, te ayudamos a exportar todo y listo.
              </p>
              <div style={{display:'flex', gap:12, alignItems:'center', flexWrap:'wrap'}}>
                <button style={{
                  background:'var(--accent)', color:'oklch(0.16 0.01 80)',
                  border:'none', borderRadius:99, padding:'14px 22px',
                  font:'500 15px/1 Geist', cursor:'pointer',
                }}>Crear mi consorcio →</button>
                <button style={{
                  background:'transparent', color:'var(--bg)',
                  border:'1px solid oklch(0.42 0.012 80)', borderRadius:99,
                  padding:'14px 22px', font:'500 15px/1 Geist', cursor:'pointer',
                }}>Hablar con ventas</button>
              </div>
            </div>
            <div className="receipt-edge" style={{
              background:'var(--paper)', color:'var(--ink)',
              borderRadius:'10px 10px 0 0', padding:'24px 28px 32px',
            }}>
              <div className="mono" style={{fontSize:10, letterSpacing:'0.08em', color:'var(--ink-3)', marginBottom:10}}>
                COMPROBANTE · ALTA DE CONSORCIO
              </div>
              <div className="serif" style={{fontSize:22, lineHeight:1.2, marginBottom:18, fontWeight:500}}>
                Edificio Las Heras 2840
              </div>
              {[
                ['Unidades', '24'],
                ['Administradores', '2'],
                ['Periodo de prueba', '30 días'],
                ['Costo', '$ 0,00'],
              ].map(([k,v],i)=>(
                <div key={i} style={{
                  display:'flex', justifyContent:'space-between',
                  padding:'10px 0', borderTop: i===0 ? '1px dashed var(--rule)' : '1px dashed var(--rule)',
                  fontSize:13,
                }}>
                  <span style={{color:'var(--ink-3)'}}>{k}</span>
                  <span className="mono">{v}</span>
                </div>
              ))}
              <div style={{
                marginTop:14, paddingTop:14, borderTop:'2px solid var(--ink)',
                display:'flex', justifyContent:'space-between', alignItems:'center',
              }}>
                <span className="mono" style={{fontSize:11}}>TOTAL HOY</span>
                <span className="serif" style={{fontSize:24, fontWeight:500, color:'var(--accent-ink)'}}>$ 0,00</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- footer ---------------- */

function Footer() {
  return (
    <footer style={{padding:'56px 0 36px', background:'var(--bg)', borderTop:'1px solid var(--rule)'}}>
      <div className="container">
        <div style={{display:'grid', gridTemplateColumns:'2fr 1fr 1fr 1fr', gap:32, marginBottom:48}}>
          <div>
            <Logo />
            <p style={{maxWidth:340, color:'var(--ink-3)', fontSize:14, lineHeight:1.5, marginTop:14}}>
              Software de expensas para consorcios argentinos. Hecho en Buenos Aires por gente que también vivía en edificios con planilla rota.
            </p>
          </div>
          {[
            ['Producto', ['Cómo funciona','Precios','Cambios (changelog)','Estado del sistema']],
            ['Empresa',  ['Sobre nosotros','Blog','Trabajá con nosotros','Contacto']],
            ['Legal',    ['Términos','Privacidad','Procesamiento de datos','Cookies']],
          ].map(([title, items],i)=>(
            <div key={i}>
              <div className="label" style={{marginBottom:14}}>{title}</div>
              <ul style={{listStyle:'none', padding:0, margin:0, display:'flex', flexDirection:'column', gap:10}}>
                {items.map((it,k)=>(
                  <li key={k}><a className="link" href="#" style={{fontSize:14, color:'var(--ink-2)', backgroundImage:'none', textDecoration:'none'}}>{it}</a></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div style={{
          display:'flex', justifyContent:'space-between', alignItems:'center',
          paddingTop:24, borderTop:'1px solid var(--rule)',
          color:'var(--ink-3)', fontSize:12,
        }}>
          <div className="mono">© 2026 Expensas Claras SAS · CUIT 30-71234567-8</div>
          <div className="mono">Hecho en Buenos Aires · v1.0.0</div>
        </div>
      </div>
    </footer>
  );
}

/* ---------------- Tweaks ---------------- */

function TweaksUI({ tweaks, setTweak }) {
  return (
    <TweaksPanel title="Tweaks">
      <TweakSection title="Marca">
        <TweakSlider label="Tono del acento" value={tweaks.accentHue} onChange={v=>setTweak('accentHue', v)} min={0} max={360} step={1} />
      </TweakSection>
      <TweakSection title="Hero">
        <TweakRadio label="Mensaje principal" value={tweaks.heroVariant} onChange={v=>setTweak('heroVariant', v)} options={[
          { value:'ledger', label:'Cada peso' },
          { value:'direct', label:'Crea cuentas' },
          { value:'bold',   label:'Adiós Excel' },
        ]} />
      </TweakSection>
      <TweakSection title="Apariencia">
        <TweakToggle label="Modo oscuro" value={tweaks.dark} onChange={v=>setTweak('dark', v)} />
        <TweakToggle label="Marquesina de features" value={tweaks.showMarquee} onChange={v=>setTweak('showMarquee', v)} />
      </TweakSection>
    </TweaksPanel>
  );
}

/* ---------------- root ---------------- */

function App() {
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);

  useEffect(() => {
    document.documentElement.style.setProperty('--accent-h', tweaks.accentHue);
    document.documentElement.classList.toggle('dark', !!tweaks.dark);
  }, [tweaks.accentHue, tweaks.dark]);

  return (
    <div data-screen-label="01 Landing">
      <Nav dark={tweaks.dark} onToggleDark={()=>setTweak('dark', !tweaks.dark)} />
      <Hero variant={tweaks.heroVariant} />
      {tweaks.showMarquee && <Marquee />}
      <Problem />
      <HowItWorks />
      <Roles />
      <Features />
      <Testimonial />
      <Pricing />
      <FAQ />
      <FinalCTA />
      <Footer />
      <TweaksUI tweaks={tweaks} setTweak={setTweak} />
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
