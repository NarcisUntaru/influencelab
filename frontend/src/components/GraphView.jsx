import { useEffect, useRef } from 'react';
import cytoscape from 'cytoscape';

const STYLE = [
  {
    selector: 'node',
    style: {
      'background-color': '#257de0',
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
    },
  },
  {
    selector: 'edge',
    style: { width: 1, 'line-color': '#c3c9d2', 'curve-style': 'haystack', opacity: 0.8 },
  },
  { selector: '.faded', style: { opacity: 0.15 } },
  { selector: 'node.hover', style: { 'border-color': '#191919', 'border-width': 2.5 } },
  { selector: 'edge.hover', style: { 'line-color': '#5b6574', width: 1.8, opacity: 1 } },
  {
    selector: 'node:selected',
    style: { 'border-color': '#191919', 'border-width': 3.5, 'overlay-opacity': 0 },
  },
];

function nodeSize(degree, maxDegree) {
  return 20 + 34 * Math.sqrt(degree / Math.max(maxDegree, 1));
}

function toElements(graph) {
  const degree = Object.fromEntries(graph.nodes.map((n) => [n.id, 0]));
  graph.edges.forEach((e) => {
    degree[e.source] += 1;
    degree[e.target] += 1;
  });
  const maxDeg = Math.max(...Object.values(degree), 1);
  // Etichetele lungi (de ex. personajele din Les Miserables) se afiseaza doar la hover/selectie.
  const short = graph.nodes.every((n) => n.label.length <= 3);
  return [
    ...graph.nodes.map((n) => ({
      group: 'nodes',
      data: { id: n.id, label: short ? n.label : '', size: nodeSize(degree[n.id], maxDeg) },
      position: { x: n.x, y: n.y },
    })),
    ...graph.edges.map((e, i) => ({
      group: 'edges',
      data: { id: `e${i}`, source: e.source, target: e.target },
    })),
  ];
}

export default function GraphView({ graph, selected, onSelect }) {
  const containerRef = useRef(null);
  const cyRef = useRef(null);
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    if (!graph) return undefined;
    const cy = cytoscape({
      container: containerRef.current,
      elements: toElements(graph),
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
    cy.on('mouseout', 'node', () => cy.elements().removeClass('faded hover'));
    cy.on('tap', 'node', (evt) => onSelectRef.current?.(evt.target.id()));
    cy.on('tap', (evt) => {
      if (evt.target === cy) onSelectRef.current?.(null);
    });

    cyRef.current = cy;
    return () => {
      cy.destroy();
      cyRef.current = null;
    };
  }, [graph]);

  // Sincronizeaza selectia venita din exterior (de ex. din panoul lateral).
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.nodes(':selected').unselect();
    if (selected) cy.getElementById(selected).select();
  }, [selected, graph]);

  const fit = () => cyRef.current?.animate({ fit: { padding: 30 }, duration: 300 });

  return (
    <div className="graph-wrap">
      <div ref={containerRef} className="graph-canvas" />
      {graph && (
        <div className="graph-toolbar">
          <button type="button" onClick={fit} title="Incadreaza tot graful">
            Incadreaza
          </button>
        </div>
      )}
      {!graph && <div className="graph-empty">Alege o retea din panoul din stanga.</div>}
    </div>
  );
}
