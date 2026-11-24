'use client';
import { useState } from 'react';
import { track } from './Analytics';

/** Click-to-load map: nothing from Google loads until the visitor asks for the map. */
export function MapEmbed({ src, link, todo }: { src?: string; link?: string; todo: boolean }) {
  const [show, setShow] = useState(false);
  if (!src && !link && !todo) return null;
  return (
    <div className="map">
      {show && src ? (
        <iframe src={src} title="Map showing the location of the classes" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      ) : (
        <div className="map-facade">
          {src && <button type="button" className="btn btn-outline" onClick={() => { setShow(true); track('map_click', { link_location: 'contact_map' }); }}>Show map</button>}
          {!src && todo && <span className="todo">Google Maps embed link</span>}
          {link && <a className="link-arrow" href={link} target="_blank" rel="noopener" data-track="map_click"><span>Open in Google Maps</span></a>}
        </div>
      )}
    </div>
  );
}
