import { useEffect, useRef } from "react";
import L from "leaflet";

// Fix default Leaflet icon paths in Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

export default function TripMap({
  origin = { name: "Delhi", lat: 28.6139, lng: 77.2090 },
  destination = { name: "Manali", lat: 32.2396, lng: 77.1887 },
  attractions = [],
  className = "h-80 w-full rounded-xl overflow-hidden shadow-inner",
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Destroy existing instance if already created
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const centerLat = destination.lat || 28.6139;
    const centerLng = destination.lng || 77.2090;

    const map = L.map(mapContainerRef.current, {
      center: [centerLat, centerLng],
      zoom: 9,
      zoomControl: true,
      scrollWheelZoom: false,
    });
    mapInstanceRef.current = map;

    // Use free OpenStreetMap tile provider
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(map);

    const bounds = [];

    // Origin marker (blue)
    if (origin && origin.lat && origin.lng) {
      const originIcon = L.divIcon({
        className: "custom-div-icon",
        html: `<div style="background-color:#3B82F6;width:24px;height:24px;border-radius:50%;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;color:white;font-weight:bold;font-size:10px;">O</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });
      L.marker([origin.lat, origin.lng], { icon: originIcon })
        .addTo(map)
        .bindPopup(`<b>Starting Location:</b><br/>${origin.name || "Origin"}`);
      bounds.push([origin.lat, origin.lng]);
    }

    // Destination main marker (emerald)
    if (destination && destination.lat && destination.lng) {
      const destIcon = L.divIcon({
        className: "custom-div-icon",
        html: `<div style="background-color:#10B981;width:28px;height:28px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;color:white;font-weight:bold;font-size:12px;">★</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      L.marker([destination.lat, destination.lng], { icon: destIcon })
        .addTo(map)
        .bindPopup(`<b>Destination:</b><br/>${destination.name}<br/><span style="color:#10B981;font-weight:600;">Main Hub</span>`);
      bounds.push([destination.lat, destination.lng]);
    }

    // Attraction markers (amber)
    if (Array.isArray(attractions)) {
      attractions.forEach((att, idx) => {
        if (att.lat && att.lng) {
          const attIcon = L.divIcon({
            className: "custom-div-icon",
            html: `<div style="background-color:#F59E0B;width:20px;height:20px;border-radius:50%;border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.25);display:flex;align-items:center;justify-content:center;color:white;font-weight:bold;font-size:10px;">${idx + 1}</div>`,
            iconSize: [20, 20],
            iconAnchor: [10, 10],
          });
          const feeText = att.fee !== undefined ? ` · Fee: ₹${att.fee}` : "";
          const slotText = att.slot ? `(${att.slot})` : "";
          L.marker([att.lat, att.lng], { icon: attIcon })
            .addTo(map)
            .bindPopup(`<b>${att.name}</b> ${slotText}<br/>${feeText}`);
          bounds.push([att.lat, att.lng]);
        }
      });
    }

    // Connect origin and destination with dashed polyline route
    if (origin && destination && origin.lat && destination.lat) {
      const routeLine = L.polyline(
        [
          [origin.lat, origin.lng],
          [destination.lat, destination.lng],
        ],
        { color: "#3B82F6", weight: 3, opacity: 0.7, dashArray: "6, 8" }
      ).addTo(map);
    }

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [origin?.lat, origin?.lng, destination?.lat, destination?.lng, JSON.stringify(attractions)]);

  return (
    <div className="relative">
      <div ref={mapContainerRef} className={className} />
      <div className="absolute bottom-2 left-2 z-[400] bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-md text-[11px] font-medium text-gray-700 shadow border border-gray-200 flex items-center gap-2">
        <span className="inline-block w-2.5 h-2.5 rounded-full bg-blue-500"></span> Origin
        <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Destination
        <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500"></span> Attractions
      </div>
    </div>
  );
}
