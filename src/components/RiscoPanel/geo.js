import { feature, mesh, merge } from 'topojson-client';
import { geoArea, geoPath, geoMercator } from 'd3';

export const W = 800;
export const H = 740;

// polígonos com sentido de anel invertido ocupam o globo inteiro no d3-geo; corrige
export function fixWinding(geo) {
  if (geo && geoArea(geo) > 2 * Math.PI) {
    const rev = (p) => p.map((r) => r.slice().reverse());
    geo.coordinates = geo.type === 'Polygon' ? rev(geo.coordinates) : geo.coordinates.map(rev);
  }
  return geo;
}

export function buildGeo(topo) {
  const obj = topo.objects.mun;
  const fc = feature(topo, obj);
  const featBy = new Map();
  fc.features.forEach((f) => { fixWinding(f.geometry); featBy.set(String(f.id), f); });
  const path = geoPath(geoMercator().fitExtent([[6, 6], [W - 6, H - 6]], fc));
  const shapes = fc.features.map((f) => ({ code: String(f.id), d: path(f) }));
  const ufMesh = path(mesh(topo, obj, (a, b) => a === b || String(a.id).slice(0, 2) !== String(b.id).slice(0, 2)));
  return { topo, obj, featBy, path, shapes, ufMesh };
}

// contorno de uma UF (dissolve os municípios com o mesmo prefixo IBGE)
export function ufShape(geo, code) {
  const geoms = geo.topo.objects.mun.geometries.filter((g) => String(g.id).slice(0, 2) === code);
  const merged = fixWinding(merge(geo.topo, geoms));
  return { d: geo.path(merged), bounds: geo.path.bounds(merged) };
}
