/**
 * i-Sultan OS — Geo-Tag Validation Utilities
 *
 * Validates that photo evidence was taken within an acceptable radius
 * of the registered project site coordinates.
 */

const EARTH_RADIUS_KM = 6371;

/**
 * Haversine distance between two lat/lng points in kilometres.
 */
function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Returns true when the photo's geo-tag is within `radiusKm` of the site.
 * Default radius: 0.5 km (500 m).
 */
function isWithinSiteRadius(photoLat, photoLng, siteLat, siteLng, radiusKm = 0.5) {
  const dist = haversineKm(photoLat, photoLng, siteLat, siteLng);
  return { withinRadius: dist <= radiusKm, distanceKm: Math.round(dist * 1000) / 1000 };
}

module.exports = { haversineKm, isWithinSiteRadius };
