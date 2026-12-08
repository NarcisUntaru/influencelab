import { useEffect, useRef } from 'react';
import cytoscape from 'cytoscape';
import { downloadBlob } from '../download.js';
import { NEUTRAL } from '../palette.js';

const STYLE = [
  {
    selector: 'node',
    style: {
      'background-color': 'data(color)',
      width: 'data(size)',
      height: 'data(size)',
      label: 'data(label)',
      'font-size': 11,
      color: '#ffffff',
      'text-valign': 'center',
      'text-halign': 'center',
      'border-width': 1.5,
      'border-color': '#ffffff',
      'min-zoomed-font-size': 7,
      'transition-property': 'width, height, background-color',
      'transition-duration': 250,
    },
  },
  {
    selector: 'node.bridge',
    style: {
      'outline-width': 2.5,
      'outline-color': '#191919',
      'outline-offset': 2,
    },
  },
  {
    selector: 'node.seed',
    style: {
      'outline-width': 3,
      'outline-color': '#6a4ce2',
      'outline-offset': 2,
    },
  },
  {
    selector: 'edge',
    style: { width: 1, 'line-color': '#c3c9d2', 'curve-style': 'haystack', opacity: 0.8 },
  },
  { selector: '.faded', style: { opacity: 0.15 } },
  { selector: 'node.removed', style: { opacity: 0.18, 'border-width': 0 } },
  { selector: 'edge.removed', style: { opacity: 0.06 } },
  { selector: 'node.hover', style: { 'border-color': '#191919', 'border-width': 2.5 } },
  { selector: 'edge.hover', style: { 'line-color': '#5b6574', width: 1.8, opacity: 1 } },
  {
    selector: 'node:selected',
    style: { 'border-color': '#191919', 'border-width': 3.5, 'overlay-opacity': 0 },
  },
  {
    // Etichetele lungi (de ex. personajele din Les Miserables) apar sub nod la hover/selectie.
    selector: 'node.long.hover, node.long:selected',
    style: {
      label: 'data(name)',
      color: '#191919',
      'text-valign': 'bottom',
      'text-margin-y': 4,
      'text-background-color': '#ffffff',
      'text-background-opacity': 0.85,
      'text-background-padding': 2,
      'z-index': 10,
    },
  },
];

function toElements(graph, nodeStyles) {
  const short = graph.nodes.every((n) => n.label.length <= 3);
  return [
    ...graph.nodes.map((n) => {
      const st = nodeStyles?.[n.id];
      return {
        group: 'nodes',
        data: {
          id: n.id,
          name: n.label,
          label: short ? n.label : '',
          size: st?.size ?? 20,
          color: st?.color ?? NEUTRAL,
        },
        position: { x: n.x, y: n.y },
        classes: [short ? '' : 'long', st?.bridge ? 'bridge' : '', st?.seed ? 'seed' : '']
          .join(' ')
          .trim(),
      };
    }),
    ...graph.edges.map((e, i) => ({
      group: 'edges',
      data: { id: `e${i}`, source: e.source, target: e.target },
    })),
  ];
}

export default function GraphView({ graph, nodeStyles, selected, onSelect, fileBase }) {
  const containerRef = useRef(null);
  const cyRef = useRef(null);
  const onSelectRef = useRef(onSelect);
  const stylesRef = useRef(nodeStyles);

  useEffect(() => {
    onSelectRef.current = onSelect;
    stylesRef.current = nodeStyles;
  }, [onSelect, nodeStyles]);

  useEffect(() => {
    if (!graph) return undefined;
    const container = containerRef.current;
    const cy = cytoscape({
      container,
      elements: toElements(graph, stylesRef.current),
      style: STYLE,
      layout: { name: 'preset', fit: true, padding: 30 },
      minZoom: 0.1,
      maxZoom: 6,
      wheelSensitivity: 0.3,
      boxSelectionEnabled: false,
      selectionType: 'single',
    });

    cy.on('mouseover', 'node', (evt) => {
      const hood = evt.target.closedNeighborhood();
      cy.elements().not(hood).addClass('faded');
      hood.addClass('hover');
    });
    const clearHover = () => cy.elements().removeClass('faded hover');
    cy.on('mouseout', 'node', clearHover);
    // daca mouse-ul paraseste direct containerul, cytoscape nu emite mouseout pe nod
    container.addEventListener('mouseleave', clearHover);
    cy.on('tap', 'node', (evt) => onSelectRef.current?.(evt.target.id()));
    cy.on('tap', (evt) => {
      if (evt.target === cy) onSelectRef.current?.(null);
    });

    // Containerul isi poate schimba marimea (de ex. cand apare panoul de simulare).
    let last = null;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      cy.resize();
      // la o schimbare reala de marime (nu la primul apel), reincadreaza graful
      if (last && (Math.abs(last.width - width) > 1 || Math.abs(last.height - height) > 1)) {
        cy.fit(undefined, 30);
      }
      last = { width, height };
    });
    observer.observe(container);

    cyRef.current = cy;
    return () => {
      observer.disconnect();
      container.removeEventListener('mouseleave', clearHover);
      cy.destroy();
      cyRef.current = null;
    };
  }, [graph]);

  // Marimea, culoarea si evidentierea punctilor se actualizeaza fara a reconstrui graful.
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy || !nodeStyles) return;
    cy.batch(() => {
      cy.nodes().forEach((n) => {
        const st = nodeStyles[n.id()];
        if (!st) return;
        n.data({ size: st.size, color: st.color });
        n.toggleClass('bridge', Boolean(st.bridge));
        n.toggleClass('seed', Boolean(st.seed));
        n.toggleClass('removed', Boolean(st.removed));
      });
      cy.edges().forEach((e) => {
        e.toggleClass('removed', e.source().hasClass('removed') || e.target().hasClass('removed'));
      });
    });
  }, [nodeStyles, graph]);

  // Sincronizeaza selectia venita din exterior (panoul lateral sau tabel).
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.nodes(':selected').unselect();
    if (selected) cy.getElementById(selected).select();
  }, [selected, graph]);

  const fit = () => cyRef.current?.animate({ fit: { padding: 30 }, duration: 300 });
  const exportPng = () => {
    const blob = cyRef.current?.png({ output: 'blob', full: true, scale: 2, bg: '#ffffff' });
    if (blob) downloadBlob(`${fileBase || 'retea'}-graf.png`, blob);
  };

  return (
    <div className="graph-wrap">
      <div ref={containerRef} className="graph-canvas" />
      {graph && (
        <div className="graph-toolbar">
          <button type="button" onClick={fit} title="Incadreaza tot graful">
            Incadreaza
          </button>
          <button type="button" onClick={exportPng} title="Descarca graful ca imagine PNG">
            PNG
          </button>
        </div>
      )}
      {!graph && <div className="graph-empty">Alege o retea din panoul din stanga.</div>}
    </div>
  );
}
