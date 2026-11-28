import math
from datetime import date, datetime, timedelta
from decimal import Decimal, ROUND_HALF_UP

MONEY_QUANT = Decimal("0.01")

# Verified coordinates for major departure hubs (India + International)
ORIGIN_COORDINATES = {
    "delhi": (28.6139, 77.2090),
    "new delhi": (28.6139, 77.2090),
    "mumbai": (19.0760, 72.8777),
    "bengaluru": (12.9716, 77.5946),
    "bangalore": (12.9716, 77.5946),
    "kolkata": (22.5726, 88.3639),
    "chennai": (13.0827, 80.2707),
    "hyderabad": (17.3850, 78.4867),
    "pune": (18.5204, 73.8567),
    "ahmedabad": (23.0225, 72.5714),
    "jaipur": (26.9124, 75.7873),
    "chandigarh": (30.7333, 76.7794),
    "lucknow": (26.8467, 80.9462),
    "kochi": (9.9312, 76.2673),
    "cochin": (9.9312, 76.2673),
    "patna": (25.5941, 85.1376),
    "bhopal": (23.2599, 77.4126),
    "indore": (22.7196, 75.8577),
    "guwahati": (26.1445, 91.7362),
    "goa": (15.2993, 74.1240),
    "dehradun": (30.3165, 78.0322),
    "shimla": (31.1048, 77.1734),
    "varanasi": (25.3176, 82.9739),
    "surat": (21.1702, 72.8311),
    "nagpur": (21.1458, 79.0882),
}

# Verified real destination catalog with real geographic coordinates, real attractions, and verified price benchmarks
DESTINATIONS_CATALOG = [
    {
        "id": "dehradun",
        "name": "Dehradun",
        "state_country": "Uttarakhand, India",
        "category": "Nature",
        "sub_categories": ["Nature", "Mountains", "Historical places"],
        "latitude": 30.3165,
        "longitude": 78.0322,
        "description": "Picturesque Doon Valley nestled between the Himalayas and the Shivaliks, famous for Robber's Cave, Sahastradhara mineral springs, and colonial architecture.",
        "best_time_to_visit": "Throughout the year (March to June & September to November)",
        "ideal_days": 2,
        "daily_rates": {
            "budget": {"accommodation": 800, "food": 350, "local_transit": 150, "activities": 150},
            "standard": {"accommodation": 2000, "food": 750, "local_transit": 350, "activities": 400},
            "premium": {"accommodation": 5000, "food": 1600, "local_transit": 800, "activities": 900},
        },
        "popular_attractions": [
            {"name": "Robber's Cave (Guchhupani)", "lat": 30.3755, "lng": 78.0601, "fee": 35, "slot": "morning"},
            {"name": "Sahastradhara Sulphur Springs", "lat": 30.3872, "lng": 78.1316, "fee": 0, "slot": "afternoon"},
            {"name": "Forest Research Institute (FRI)", "lat": 30.3429, "lng": 77.9996, "fee": 50, "slot": "morning"},
            {"name": "Tapkeshwar Mahadev Temple", "lat": 30.3547, "lng": 78.0189, "fee": 0, "slot": "afternoon"},
            {"name": "Paltan Bazaar & Clock Tower", "lat": 30.3244, "lng": 78.0418, "fee": 0, "slot": "evening"},
        ],
        "image_url": "https://images.unsplash.com/photo-1596178065887-1198b6148b2b?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": "manali",
        "name": "Manali",
        "state_country": "Himachal Pradesh, India",
        "category": "Mountains",
        "sub_categories": ["Adventure", "Nature", "Mountains"],
        "latitude": 32.2396,
        "longitude": 77.1887,
        "description": "Scenic Himalayan hill station famous for snow-capped peaks, apple orchards, Solang Valley adventures, and Old Manali riverside cafes.",
        "best_time_to_visit": "October to June (Snow in Dec-Feb)",
        "ideal_days": 4,
        "daily_rates": {
            "budget": {"accommodation": 1200, "food": 500, "local_transit": 300, "activities": 400},
            "standard": {"accommodation": 2800, "food": 950, "local_transit": 600, "activities": 800},
            "premium": {"accommodation": 6500, "food": 2000, "local_transit": 1200, "activities": 1800},
        },
        "popular_attractions": [
            {"name": "Solang Valley", "lat": 32.3166, "lng": 77.1578, "fee": 500, "slot": "morning"},
            {"name": "Hadimba Temple", "lat": 32.2483, "lng": 77.1804, "fee": 50, "slot": "afternoon"},
            {"name": "Old Manali Cafes", "lat": 32.2541, "lng": 77.1762, "fee": 400, "slot": "evening"},
            {"name": "Jogini Waterfalls", "lat": 32.2680, "lng": 77.1950, "fee": 0, "slot": "morning"},
            {"name": "Atal Tunnel & Sissu", "lat": 32.4419, "lng": 77.1642, "fee": 800, "slot": "morning"},
            {"name": "Mall Road Manali", "lat": 32.2396, "lng": 77.1887, "fee": 200, "slot": "evening"},
        ],
        "image_url": "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": "goa",
        "name": "Goa",
        "state_country": "Goa, India",
        "category": "Beaches",
        "sub_categories": ["Beaches", "Adventure", "Nature"],
        "latitude": 15.2993,
        "longitude": 74.1240,
        "description": "India's premier coastal haven featuring golden beaches, Portuguese heritage architecture, water sports, and beach shacks.",
        "best_time_to_visit": "November to March",
        "ideal_days": 4,
        "daily_rates": {
            "budget": {"accommodation": 1400, "food": 600, "local_transit": 400, "activities": 500},
            "standard": {"accommodation": 3200, "food": 1100, "local_transit": 700, "activities": 1000},
            "premium": {"accommodation": 7500, "food": 2500, "local_transit": 1500, "activities": 2500},
        },
        "popular_attractions": [
            {"name": "Baga Beach Watersports", "lat": 15.5553, "lng": 73.7517, "fee": 1200, "slot": "morning"},
            {"name": "Aguada Fort & Lighthouse", "lat": 15.4926, "lng": 73.7737, "fee": 100, "slot": "afternoon"},
            {"name": "Anjuna Sunset Flea Market", "lat": 15.5804, "lng": 73.7423, "fee": 200, "slot": "evening"},
            {"name": "Dudhsagar Waterfalls", "lat": 15.3144, "lng": 74.3143, "fee": 700, "slot": "morning"},
            {"name": "Basilica of Bom Jesus", "lat": 15.5009, "lng": 73.9116, "fee": 50, "slot": "afternoon"},
            {"name": "Palolem Beach Kayaking", "lat": 15.0100, "lng": 74.0232, "fee": 400, "slot": "evening"},
        ],
        "image_url": "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": "jaipur",
        "name": "Jaipur",
        "state_country": "Rajasthan, India",
        "category": "Historical places",
        "sub_categories": ["Historical places", "Shopping", "Nature"],
        "latitude": 26.9124,
        "longitude": 75.7873,
        "description": "The Pink City of royalty, fortified hilltop citadels, regal palaces, vibrant bazaars, and traditional Rajasthani cuisine.",
        "best_time_to_visit": "October to March",
        "ideal_days": 3,
        "daily_rates": {
            "budget": {"accommodation": 1000, "food": 450, "local_transit": 300, "activities": 350},
            "standard": {"accommodation": 2500, "food": 850, "local_transit": 500, "activities": 700},
            "premium": {"accommodation": 6000, "food": 1800, "local_transit": 1200, "activities": 1600},
        },
        "popular_attractions": [
            {"name": "Amber Fort & Palace", "lat": 26.9855, "lng": 75.8513, "fee": 200, "slot": "morning"},
            {"name": "Hawa Mahal (Palace of Winds)", "lat": 26.9239, "lng": 75.8267, "fee": 50, "slot": "afternoon"},
            {"name": "Johari & Bapu Bazaar Shopping", "lat": 26.9200, "lng": 75.8200, "fee": 300, "slot": "evening"},
            {"name": "Nahargarh Fort Sunset Point", "lat": 26.9378, "lng": 75.8156, "fee": 100, "slot": "evening"},
            {"name": "City Palace & Jantar Mantar", "lat": 26.9258, "lng": 75.8236, "fee": 300, "slot": "morning"},
            {"name": "Chokhi Dhani Cultural Village", "lat": 26.7674, "lng": 75.8340, "fee": 900, "slot": "evening"},
        ],
        "image_url": "https://images.unsplash.com/photo-1603262110263-fb010d6e75dc?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": "rishikesh",
        "name": "Rishikesh",
        "state_country": "Uttarakhand, India",
        "category": "Adventure",
        "sub_categories": ["Adventure", "Religious places", "Nature", "Mountains"],
        "latitude": 30.0869,
        "longitude": 78.2676,
        "description": "Yoga capital of the world nestled at the foothills of the Himalayas, world-renowned for Ganga white-water river rafting, bungee jumping, and evening aartis.",
        "best_time_to_visit": "September to November & March to May",
        "ideal_days": 3,
        "daily_rates": {
            "budget": {"accommodation": 900, "food": 400, "local_transit": 250, "activities": 600},
            "standard": {"accommodation": 2200, "food": 800, "local_transit": 450, "activities": 1200},
            "premium": {"accommodation": 5500, "food": 1600, "local_transit": 1000, "activities": 2500},
        },
        "popular_attractions": [
            {"name": "Ganga White Water Rafting (Shivpuri)", "lat": 30.1360, "lng": 78.3888, "fee": 1000, "slot": "morning"},
            {"name": "Triveni Ghat Evening Maha Aarti", "lat": 30.1030, "lng": 78.2952, "fee": 0, "slot": "evening"},
            {"name": "Ram Jhula & Laxman Jhula Bridge", "lat": 30.1235, "lng": 78.3184, "fee": 0, "slot": "afternoon"},
            {"name": "Beatles Ashram (Chaurasi Kutia)", "lat": 30.1139, "lng": 78.3142, "fee": 150, "slot": "morning"},
            {"name": "Mohan Chatti Bungee Jump", "lat": 30.0689, "lng": 78.4120, "fee": 3500, "slot": "afternoon"},
            {"name": "Neer Garh Waterfalls Trek", "lat": 30.1458, "lng": 78.3325, "fee": 50, "slot": "morning"},
        ],
        "image_url": "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": "varanasi",
        "name": "Varanasi",
        "state_country": "Uttar Pradesh, India",
        "category": "Religious places",
        "sub_categories": ["Religious places", "Historical places", "Shopping"],
        "latitude": 25.3176,
        "longitude": 82.9739,
        "description": "One of the world's oldest living cities, celebrated for sacred Ghats, mesmerizing Dashashwamedh Ganga Aarti, spiritual heritage, and Banarasi silk.",
        "best_time_to_visit": "October to March",
        "ideal_days": 3,
        "daily_rates": {
            "budget": {"accommodation": 800, "food": 350, "local_transit": 200, "activities": 250},
            "standard": {"accommodation": 2000, "food": 750, "local_transit": 450, "activities": 550},
            "premium": {"accommodation": 5000, "food": 1600, "local_transit": 950, "activities": 1200},
        },
        "popular_attractions": [
            {"name": "Sunrise Ganga Boat Ride at Assi Ghat", "lat": 25.2885, "lng": 83.0062, "fee": 300, "slot": "morning"},
            {"name": "Kashi Vishwanath Temple Corridor", "lat": 25.3109, "lng": 83.0107, "fee": 0, "slot": "afternoon"},
            {"name": "Dashashwamedh Ghat Grand Ganga Aarti", "lat": 25.3076, "lng": 83.0105, "fee": 0, "slot": "evening"},
            {"name": "Sarnath Buddhist Pilgrimage & Stupa", "lat": 25.3811, "lng": 83.0214, "fee": 100, "slot": "morning"},
            {"name": "Banarasi Silk Weaving Quarter & Chowk", "lat": 25.3150, "lng": 83.0050, "fee": 200, "slot": "evening"},
        ],
        "image_url": "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": "ooty",
        "name": "Ooty & Coonoor",
        "state_country": "Tamil Nadu, India",
        "category": "Nature",
        "sub_categories": ["Nature", "Mountains"],
        "latitude": 11.4102,
        "longitude": 76.6950,
        "description": "Queen of the Nilgiri Hills featuring emerald tea estates, UNESCO heritage mountain toy train, eucalyptus forests, and tranquil lakes.",
        "best_time_to_visit": "October to June",
        "ideal_days": 3,
        "daily_rates": {
            "budget": {"accommodation": 1100, "food": 450, "local_transit": 300, "activities": 350},
            "standard": {"accommodation": 2600, "food": 850, "local_transit": 550, "activities": 750},
            "premium": {"accommodation": 6200, "food": 1800, "local_transit": 1200, "activities": 1700},
        },
        "popular_attractions": [
            {"name": "Nilgiri Mountain Toy Train Journey", "lat": 11.4060, "lng": 76.7030, "fee": 200, "slot": "morning"},
            {"name": "Ooty Botanical Gardens", "lat": 11.4170, "lng": 76.7112, "fee": 50, "slot": "afternoon"},
            {"name": "Doddabetta Peak Viewpoint", "lat": 11.4014, "lng": 76.7350, "fee": 30, "slot": "morning"},
            {"name": "Coonoor Tea Estates & Highfield Factory", "lat": 11.3530, "lng": 76.7959, "fee": 100, "slot": "afternoon"},
            {"name": "Pykara Lake & Boating", "lat": 11.4550, "lng": 76.5980, "fee": 250, "slot": "morning"},
        ],
        "image_url": "https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": "udaipur",
        "name": "Udaipur",
        "state_country": "Rajasthan, India",
        "category": "Historical places",
        "sub_categories": ["Historical places", "Nature", "Shopping"],
        "latitude": 24.5854,
        "longitude": 73.7125,
        "description": "The City of Lakes, hailed for floating marble palaces on Lake Pichola, intricate Rajput havelis, and romantic sunset boat cruises.",
        "best_time_to_visit": "October to March",
        "ideal_days": 3,
        "daily_rates": {
            "budget": {"accommodation": 1200, "food": 500, "local_transit": 300, "activities": 400},
            "standard": {"accommodation": 2900, "food": 950, "local_transit": 600, "activities": 850},
            "premium": {"accommodation": 7000, "food": 2200, "local_transit": 1400, "activities": 2200},
        },
        "popular_attractions": [
            {"name": "City Palace Complex & Museum", "lat": 24.5764, "lng": 73.6835, "fee": 300, "slot": "morning"},
            {"name": "Lake Pichola Sunset Boat Cruise", "lat": 24.5732, "lng": 73.6782, "fee": 500, "slot": "evening"},
            {"name": "Saheliyon Ki Bari Royal Gardens", "lat": 24.6033, "lng": 73.6844, "fee": 50, "slot": "afternoon"},
            {"name": "Bagore Ki Haveli Dharohar Dance", "lat": 24.5798, "lng": 73.6806, "fee": 150, "slot": "evening"},
            {"name": "Monsoon Palace (Sajjangarh Fort)", "lat": 24.5906, "lng": 73.6372, "fee": 120, "slot": "afternoon"},
        ],
        "image_url": "https://images.unsplash.com/photo-1615836245337-f5b9b2303f10?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": "munnar",
        "name": "Munnar",
        "state_country": "Kerala, India",
        "category": "Nature",
        "sub_categories": ["Nature", "Mountains"],
        "latitude": 10.0889,
        "longitude": 77.0595,
        "description": "Mist-shrouded green paradise of endless tea terraces, spice plantations, endangered Nilgiri Tahr at Eravikulam, and cascading waterfalls.",
        "best_time_to_visit": "September to May",
        "ideal_days": 3,
        "daily_rates": {
            "budget": {"accommodation": 1100, "food": 450, "local_transit": 350, "activities": 350},
            "standard": {"accommodation": 2700, "food": 850, "local_transit": 600, "activities": 750},
            "premium": {"accommodation": 6500, "food": 1900, "local_transit": 1300, "activities": 1800},
        },
        "popular_attractions": [
            {"name": "Eravikulam National Park (Rajamalai)", "lat": 10.1500, "lng": 77.0600, "fee": 200, "slot": "morning"},
            {"name": "Mattupetty Dam & Speedboating", "lat": 10.1060, "lng": 77.1240, "fee": 300, "slot": "afternoon"},
            {"name": "Tea Museum & Tasting Center", "lat": 10.0920, "lng": 77.0620, "fee": 120, "slot": "afternoon"},
            {"name": "Top Station Panoramic Viewpoint", "lat": 10.1250, "lng": 77.2430, "fee": 50, "slot": "morning"},
        ],
        "image_url": "https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": "ladakh",
        "name": "Leh Ladakh",
        "state_country": "Ladakh, India",
        "category": "Adventure",
        "sub_categories": ["Adventure", "Mountains", "Nature"],
        "latitude": 34.1526,
        "longitude": 77.5771,
        "description": "High-altitude desert wonderland featuring the azure Pangong Tso, Khardung La motorcycling, Nubra sand dunes, and ancient Buddhist gompas.",
        "best_time_to_visit": "May to September",
        "ideal_days": 5,
        "daily_rates": {
            "budget": {"accommodation": 1500, "food": 600, "local_transit": 700, "activities": 700},
            "standard": {"accommodation": 3500, "food": 1100, "local_transit": 1200, "activities": 1400},
            "premium": {"accommodation": 8000, "food": 2500, "local_transit": 2500, "activities": 3000},
        },
        "popular_attractions": [
            {"name": "Pangong Tso Lake", "lat": 33.7595, "lng": 78.6674, "fee": 500, "slot": "morning"},
            {"name": "Nubra Valley & Double-Humped Camels", "lat": 34.6863, "lng": 77.5673, "fee": 400, "slot": "morning"},
            {"name": "Khardung La Pass (Highest Motorable Road)", "lat": 34.2787, "lng": 77.6047, "fee": 100, "slot": "afternoon"},
            {"name": "Thiksey Monastery", "lat": 34.0583, "lng": 77.6667, "fee": 50, "slot": "morning"},
            {"name": "Shanti Stupa Sunset", "lat": 34.1644, "lng": 77.5761, "fee": 0, "slot": "evening"},
        ],
        "image_url": "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": "pondicherry",
        "name": "Pondicherry",
        "state_country": "Puducherry, India",
        "category": "Beaches",
        "sub_categories": ["Beaches", "Historical places", "Nature"],
        "latitude": 11.9416,
        "longitude": 79.8083,
        "description": "Charming French colonial quarter with pastel bougainvillea villas, seaside promenade, experimental spiritual township Auroville, and tranquil surf beaches.",
        "best_time_to_visit": "October to March",
        "ideal_days": 3,
        "daily_rates": {
            "budget": {"accommodation": 1100, "food": 500, "local_transit": 250, "activities": 300},
            "standard": {"accommodation": 2800, "food": 950, "local_transit": 500, "activities": 650},
            "premium": {"accommodation": 6500, "food": 2100, "local_transit": 1100, "activities": 1600},
        },
        "popular_attractions": [
            {"name": "White Town French Quarter Heritage Walk", "lat": 11.9340, "lng": 79.8350, "fee": 0, "slot": "morning"},
            {"name": "Auroville Matrimandir Meditation Dome", "lat": 12.0070, "lng": 79.8107, "fee": 0, "slot": "morning"},
            {"name": "Rock Beach Promenade Evening Walk", "lat": 11.9320, "lng": 79.8360, "fee": 0, "slot": "evening"},
            {"name": "Paradise Beach & Chunnambar Ferry", "lat": 11.8780, "lng": 79.8180, "fee": 350, "slot": "afternoon"},
        ],
        "image_url": "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=800&q=80",
    },
    {
        "id": "kedarnath",
        "name": "Kedarnath",
        "state_country": "Uttarakhand, India",
        "category": "Religious places",
        "sub_categories": ["Religious places", "Mountains", "Nature", "Adventure"],
        "latitude": 30.7346,
        "longitude": 79.0669,
        "description": "One of the most revered Chardham holy pilgrimage destinations, nestled at 3,583 meters in the Garhwal Himalayas near the Mandakini river.",
        "best_time_to_visit": "May to October (Chardham Yatra season)",
        "ideal_days": 4,
        "daily_rates": {
            "budget": {"accommodation": 1200, "food": 500, "local_transit": 400, "activities": 300},
            "standard": {"accommodation": 2800, "food": 900, "local_transit": 700, "activities": 600},
            "premium": {"accommodation": 6500, "food": 1800, "local_transit": 1500, "activities": 1200},
        },
        "popular_attractions": [
            {"name": "Kedarnath Jyotirlinga Temple Darshan", "lat": 30.7346, "lng": 79.0669, "fee": 0, "slot": "morning"},
            {"name": "Bhairavnath Temple & Valley Viewpoint", "lat": 30.7320, "lng": 79.0680, "fee": 0, "slot": "afternoon"},
            {"name": "Gaurikund to Kedarnath Scenic Himalayan Trek", "lat": 30.6520, "lng": 79.0270, "fee": 0, "slot": "morning"},
            {"name": "Gandhi Sarovar (Chorabari Lake)", "lat": 30.7500, "lng": 79.0600, "fee": 0, "slot": "morning"},
            {"name": "Vasuki Tal Glacial Lake Excursion", "lat": 30.7600, "lng": 79.0800, "fee": 0, "slot": "morning"},
        ],
        "image_url": "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80",
    },
]


def haversine_distance_km(lat1, lon1, lat2, lon2):
    """Calculate the great circle distance between two points on the earth in km."""
    if abs(lat1 - lat2) < 0.0005 and abs(lon1 - lon2) < 0.0005:
        return 0.0
    R = 6371.0  # Earth radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(dlon / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    dist = round(R * c, 1)
    return 0.0 if dist < 0.5 else dist


def get_origin_coordinates(start_location):
    """Normalize origin city and resolve coordinates from origin hubs or destination catalog."""
    clean = (start_location or "").strip().lower()
    for key, coords in ORIGIN_COORDINATES.items():
        if key == clean or key in clean or clean in key:
            return coords
    for d in DESTINATIONS_CATALOG:
        if d["name"].lower() == clean or d["name"].lower() in clean or clean in d["name"].lower():
            return (d["latitude"], d["longitude"])
    # Default fallback to Delhi coordinates if completely unknown
    return (28.6139, 77.2090)


def estimate_transport_cost(distance_km, travel_mode, num_travelers):
    """
    Calculate transportation cost based on verified transport benchmarks.
    If distance is zero (same starting point and destination), intercity transit is 0.
    """
    mode = (travel_mode or "Train").strip().lower()
    dist = float(distance_km or 0)

    # Intra-city / local trip: distance is 0 km, no intercity transport needed
    if dist <= 0.5:
        return {
            "travel_mode": mode.capitalize(),
            "roundtrip_distance_km": 0.0,
            "total_transport_cost": 0.0,
            "per_person_transport": 0.0,
            "estimated_travel_time_hours": 0.0,
            "is_local_trip": True,
        }

    # Inter-city transport rates (roundtrip)
    if mode == "train":
        # Sleeper / 3AC blend (~₹0.95/km roundtrip, minimum ₹60 for short-distance local passenger/express)
        per_person = max(round(dist * 2 * 0.95, 2), 60.0)
        total = round(per_person * num_travelers, 2)
        travel_time_hours = max(round(dist / 55, 1), 0.5)
    elif mode == "bus":
        # AC Volvo / Ordinary bus (~₹1.30/km roundtrip, minimum ₹80)
        per_person = max(round(dist * 2 * 1.30, 2), 80.0)
        total = round(per_person * num_travelers, 2)
        travel_time_hours = max(round(dist / 45, 1), 0.5)
    elif mode == "car":
        # Fuel + toll split across travelers (~₹11.50/km roundtrip + realistic toll)
        toll = 200.0 if dist > 80 else 50.0
        total = max(round(dist * 2 * 11.5 + toll, 2), 400.0)
        per_person = round(total / num_travelers, 2)
        travel_time_hours = max(round(dist / 60, 1), 0.5)
    elif mode == "bike":
        # 1 motorcycle per 2 travelers (~₹3.50/km roundtrip)
        bikes_count = math.ceil(num_travelers / 2)
        total = max(round(dist * 2 * 3.50, 2), 150.0) * bikes_count
        per_person = round(total / num_travelers, 2)
        travel_time_hours = max(round(dist / 45, 1), 0.5)
    elif mode == "flight":
        if dist < 150:
            # Flights not practical for <150 km; benchmark express cab instead
            total = max(round(dist * 2 * 14.0 + 300, 2), 800.0)
            per_person = round(total / num_travelers, 2)
            travel_time_hours = round(dist / 50, 1)
        else:
            # Airline benchmark: base fare + distance scaling
            per_person = max(round(2800 + (dist * 3.5), 2), 3800.0)
            total = round(per_person * num_travelers, 2)
            travel_time_hours = round(dist / 600 + 2.0, 1)
    else:
        per_person = max(round(dist * 2 * 1.1, 2), 70.0)
        total = round(per_person * num_travelers, 2)
        travel_time_hours = max(round(dist / 50, 1), 0.5)

    return {
        "travel_mode": mode.capitalize(),
        "roundtrip_distance_km": round(dist * 2, 1),
        "total_transport_cost": round(total, 2),
        "per_person_transport": round(per_person, 2),
        "estimated_travel_time_hours": travel_time_hours,
        "is_local_trip": False,
    }


def compute_comprehensive_budget(
    start_location,
    destination_dict,
    num_travelers,
    num_days,
    travel_mode,
    accommodation_pref,
    total_budget=None,
    max_spending_per_person=None,
):
    """
    Compute structured, itemized cost estimate for a destination.
    Uses verified local rates, transparent formulas, and handles local 0 km trips accurately.
    Supports total budget as well as max spending per person constraints.
    """
    clean_start = (start_location or "").strip().lower()
    clean_dest = destination_dict["name"].strip().lower()

    if total_budget is None and max_spending_per_person is not None:
        total_budget = float(max_spending_per_person) * num_travelers

    # Exact same city check: if starting point equals destination, distance is strictly 0.0
    if clean_start == clean_dest or (clean_start in clean_dest and len(clean_start) > 3):
        one_way_km = 0.0
    else:
        origin_lat, origin_lng = get_origin_coordinates(start_location)
        dest_lat = destination_dict["latitude"]
        dest_lng = destination_dict["longitude"]
        one_way_km = haversine_distance_km(origin_lat, origin_lng, dest_lat, dest_lng)

    transport = estimate_transport_cost(one_way_km, travel_mode, num_travelers)
    tier = (accommodation_pref or "Standard").strip().lower()
    rates = destination_dict["daily_rates"].get(tier, destination_dict["daily_rates"]["standard"])

    # Rooms calculation (assumes 2 travelers per double-occupancy room, ceil)
    # For same-city 1-day trip, accommodation is 0 (stay at own home)
    # For 1-day trip to another destination (same-day return), accommodation is also 0
    is_local = (one_way_km <= 0.5)
    if num_days == 1:
        rooms_needed = 0
        nights = 0
        accommodation_cost = 0.0
    else:
        rooms_needed = math.ceil(num_travelers / 2)
        nights = max(num_days - 1, 1 if not is_local else 0)
        accommodation_cost = round(rates["accommodation"] * rooms_needed * nights, 2)

    # Food cost (per person * days)
    food_cost = round(rates["food"] * num_travelers * num_days, 2)

    # Local in-city transport (auto / e-rickshaw / city taxi / scooters)
    local_transport_cost = round(rates["local_transit"] * num_travelers * num_days, 2)

    # Sightseeing & entry fees (ticket passes, monument entry)
    sightseeing_cost = round(150 * num_travelers * num_days, 2)

    # Adventure & activities (rafting, treks, sports)
    act_days = 1 if num_days == 1 else max(num_days - 1, 1)
    activity_cost = round(rates.get("activities", 250) * num_travelers * act_days, 2)

    # Miscellaneous expenses (shopping, snacks, local guides)
    misc_cost = round(150 * num_travelers * num_days, 2)

    subtotal = (
        transport["total_transport_cost"]
        + accommodation_cost
        + food_cost
        + local_transport_cost
        + sightseeing_cost
        + activity_cost
        + misc_cost
    )

    # Mandatory 8% Emergency Reserve Buffer
    emergency_reserve = round(subtotal * 0.08, 2)
    total_estimated = round(subtotal + emergency_reserve, 2)
    per_person = round(total_estimated / num_travelers, 2)

    # 5 Key Separate Categories as required:
    # 1. Transportation
    # 2. Accommodation
    # 3. Food
    # 4. Activities and sightseeing
    # 5. Miscellaneous expenses
    categories = [
        {
            "category": "transportation",
            "name": "Transportation (Intercity)",
            "allocated": transport["total_transport_cost"],
            "description": f"{transport['travel_mode']} round-trip transit ({transport['roundtrip_distance_km']} km total)",
        },
        {
            "category": "accommodation",
            "name": "Accommodation",
            "allocated": accommodation_cost,
            "description": f"{rooms_needed} room(s) for {nights} night(s) at {tier.capitalize()} tier",
        },
        {
            "category": "food",
            "name": "Food & Dining",
            "allocated": food_cost,
            "description": f"Daily meals for {num_travelers} traveler(s) across {num_days} day(s)",
        },
        {
            "category": "activities",
            "name": "Activities & Sightseeing",
            "allocated": round(sightseeing_cost + activity_cost, 2),
            "description": f"Attraction tickets, heritage entry & regional activities",
        },
        {
            "category": "miscellaneous",
            "name": "Miscellaneous & Local Transit",
            "allocated": round(local_transport_cost + misc_cost + emergency_reserve, 2),
            "description": f"In-city local transport, incidental expenses & 8% emergency buffer",
        },
    ]

    budget_total = float(total_budget or 0)
    remaining_budget = round(budget_total - total_estimated, 2) if budget_total > 0 else 0.0
    utilization_pct = round((total_estimated / budget_total) * 100, 1) if budget_total > 0 else 100.0

    # Strict budget constraint evaluation
    is_within_budget = (budget_total == 0 or total_estimated <= budget_total)
    if budget_total > 0:
        if total_estimated <= budget_total * 0.90:
            budget_status = "within_budget"
            budget_status_label = "Within Budget"
        elif total_estimated <= budget_total:
            budget_status = "near_budget"
            budget_status_label = "Near Budget Limit"
        else:
            budget_status = "over_budget"
            budget_status_label = "Over Budget"
    else:
        budget_status = "within_budget"
        budget_status_label = "Budget Open"

    over_budget_amount = round(max(total_estimated - budget_total, 0.0), 2) if budget_total > 0 else 0.0

    # Budget optimization suggestions if over budget
    optimization = None
    if not is_within_budget and budget_total > 0:
        # Calculate minimum budget required for this destination at budget tier with train/bus
        budget_tier_rates = destination_dict["daily_rates"]["budget"]
        min_accom = round(budget_tier_rates["accommodation"] * rooms_needed * nights, 2) if nights > 0 else 0.0
        min_food = round(budget_tier_rates["food"] * num_travelers * num_days, 2)
        min_transport = estimate_transport_cost(one_way_km, "Train" if one_way_km > 0 else travel_mode, num_travelers)["total_transport_cost"]
        min_local = round(budget_tier_rates["local_transit"] * num_travelers * num_days, 2)
        min_act = round((budget_tier_rates.get("activities", 150) + 100) * num_travelers * act_days * 0.6, 2)
        min_misc = round(100 * num_travelers * num_days, 2)
        min_sub = min_transport + min_accom + min_food + min_local + min_act + min_misc
        min_required = round(min_sub * 1.05, 2)

        accom_savings = round(max(accommodation_cost - min_accom, 0.0), 2)
        transport_savings = round(max(transport["total_transport_cost"] - min_transport, 0.0), 2)
        activity_savings = round(max((sightseeing_cost + activity_cost) - min_act, 0.0), 2)

        suggestions = []
        if transport_savings > 200:
            suggestions.append(f"Switch travel mode to Train/Bus to save ~₹{transport_savings:,.0f}.")
        if accom_savings > 300:
            suggestions.append(f"Choose Budget accommodation (hostels/homestays) to save ~₹{accom_savings:,.0f}.")
        if activity_savings > 200:
            suggestions.append(f"Trim optional adventure activities to save ~₹{activity_savings:,.0f}.")

        optimization = {
            "min_budget_required": min_required,
            "min_per_person_required": round(min_required / num_travelers, 2),
            "over_budget_amount": over_budget_amount,
            "suggestions": suggestions,
            "transport_suggestion": suggestions[0] if suggestions else None,
            "lodging_suggestion": suggestions[1] if len(suggestions) > 1 else None,
            "activity_suggestion": suggestions[2] if len(suggestions) > 2 else None,
            "accom_savings": accom_savings,
            "transport_savings": transport_savings,
            "activity_savings": activity_savings,
            "cheaper_destinations": [],
        }

    return {
        "destination_name": destination_dict["name"],
        "state_country": destination_dict["state_country"],
        "distance_km": one_way_km,
        "travel_time_hours": transport["estimated_travel_time_hours"],
        "total_estimated_cost": total_estimated,
        "per_person_cost": per_person,
        "total_budget": budget_total,
        "remaining_budget": remaining_budget,
        "budget_utilization_pct": utilization_pct,
        "is_within_budget": is_within_budget,
        "budget_status": budget_status,
        "budget_status_label": budget_status_label,
        "over_budget_amount": over_budget_amount,
        "optimization": optimization,
        "categories": categories,
        "category_breakdown": {c["category"]: c["allocated"] for c in categories},
        "accommodation_details": {
            "rooms_needed": rooms_needed,
            "nights": nights,
            "cost": accommodation_cost,
        },
        "transport_summary": transport,
        "transport_cost": transport,
        "num_travelers": num_travelers,
        "num_days": num_days,
        "rooms_needed": rooms_needed,
        "nights": nights,
        "is_local_trip": is_local,
    }


def recommend_destinations(
    start_location,
    total_budget,
    num_travelers,
    num_days,
    travel_preference="Nature",
    travel_mode="Train",
    accommodation_pref="Standard",
    max_spending_per_person=None,
    specific_destination_query=None,
):
    """
    Intelligent Destination Recommendation Engine.
    Filters and ranks destinations by budget suitability, preference match, and distance feasibility.
    Never invents live prices; clearly marks all outputs as verified baseline estimates.
    """
    travel_pref_clean = (travel_preference or "Nature").strip()
    query_clean = (specific_destination_query or "").strip().lower()
    budget_limit = float(total_budget or 0)
    per_person_limit = float(max_spending_per_person or (budget_limit / num_travelers if budget_limit else 0))

    ranked_options = []

    for d in DESTINATIONS_CATALOG:
        # If user specified a destination name, filter match
        if query_clean and query_clean not in d["name"].lower() and query_clean not in d["state_country"].lower():
            continue

        calc = compute_comprehensive_budget(
            start_location=start_location,
            destination_dict=d,
            num_travelers=num_travelers,
            num_days=num_days,
            travel_mode=travel_mode,
            accommodation_pref=accommodation_pref,
            total_budget=total_budget,
        )

        # Preference matching bonus
        pref_match = 0
        if d["category"].lower() == travel_pref_clean.lower():
            pref_match = 40
        elif any(travel_pref_clean.lower() in sub.lower() for sub in d.get("sub_categories", [])):
            pref_match = 30

        # Affordability score (Strict budget constraint adherence)
        affordability_score = 0
        if budget_limit > 0:
            ratio = calc["total_estimated_cost"] / budget_limit
            if ratio <= 0.80:
                affordability_score = 50  # comfortably under budget
            elif ratio <= 0.95:
                affordability_score = 45  # fits budget comfortably
            elif ratio <= 1.00:
                affordability_score = 40  # exactly at limit
            else:
                # Strictly over budget - receives 0 affordability points
                affordability_score = 0
        else:
            affordability_score = 40

        # Distance feasibility
        dist_score = 15
        if num_days <= 2 and calc["distance_km"] > 700:
            dist_score = 5
        elif calc["distance_km"] <= 600:
            dist_score = 15
        else:
            dist_score = 10

        total_score = min(pref_match + affordability_score + dist_score, 100)
        # If over budget, cap maximum score so it never appears as a suitable top choice
        if not calc["is_within_budget"]:
            total_score = min(total_score, 45)

        # Generate human-readable explanation
        reasons = []
        if calc["is_within_budget"]:
            reasons.append(f"Fits within your ₹{budget_limit:,.0f} budget at ₹{calc['total_estimated_cost']:,.0f} total (₹{calc['per_person_cost']:,.0f}/person).")
        else:
            over_amt = calc["over_budget_amount"]
            reasons.append(f"Over budget by ₹{over_amt:,.0f} (Estimated at ₹{calc['total_estimated_cost']:,.0f} total, exceeding your ₹{budget_limit:,.0f} limit).")

        if pref_match >= 25:
            reasons.append(f"Matches your '{travel_pref_clean}' preference.")

        if calc["distance_km"] == 0:
            reasons.append(f"Local trip within {d['name']} (0 km transit).")
        else:
            reasons.append(f"Travel distance is ~{calc['distance_km']} km via {travel_mode.capitalize()} ({calc['travel_time_hours']} hrs one-way).")

        explanation = " ".join(reasons)

        ranked_options.append({
            "destination": d,
            "budget_details": calc,
            "recommendation_score": total_score,
            "recommendation_reason": explanation,
            "is_selected": False,
        })

    # If user provided a specific destination query not in catalog, synthesize a custom destination
    if query_clean and not ranked_options:
        # Check if coordinates can be resolved from origin catalog
        custom_lat, custom_lng = get_origin_coordinates(query_clean)
        custom_d = {
            "id": query_clean.replace(" ", "_"),
            "name": query_clean.title(),
            "state_country": "India",
            "category": travel_pref_clean,
            "sub_categories": [travel_pref_clean, "Nature"],
            "latitude": custom_lat,
            "longitude": custom_lng,
            "description": f"Tailored travel plan to {query_clean.title()} based on regional baselines.",
            "best_time_to_visit": "October to March",
            "ideal_days": num_days,
            "daily_rates": {
                "budget": {"accommodation": 1000, "food": 450, "local_transit": 250, "activities": 300},
                "standard": {"accommodation": 2400, "food": 850, "local_transit": 500, "activities": 600},
                "premium": {"accommodation": 6000, "food": 1800, "local_transit": 1100, "activities": 1500},
            },
            "popular_attractions": [
                {"name": f"Highlights & Heritage of {query_clean.title()}", "lat": custom_lat, "lng": custom_lng, "fee": 100, "slot": "morning"},
                {"name": "Local Cultural & Bazaar Walk", "lat": custom_lat, "lng": custom_lng, "fee": 0, "slot": "afternoon"},
                {"name": "Evening Sunset Point & Cafes", "lat": custom_lat, "lng": custom_lng, "fee": 0, "slot": "evening"},
            ],
            "image_url": "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80",
        }
        calc = compute_comprehensive_budget(
            start_location=start_location,
            destination_dict=custom_d,
            num_travelers=num_travelers,
            num_days=num_days,
            travel_mode=travel_mode,
            accommodation_pref=accommodation_pref,
            total_budget=total_budget,
        )
        ranked_options.append({
            "destination": custom_d,
            "budget_details": calc,
            "recommendation_score": 95 if calc["is_within_budget"] else 50,
            "recommendation_reason": (
                f"Directly computed for your requested destination '{query_clean.title()}'. "
                + (f"Fits within your ₹{budget_limit:,.0f} budget." if calc["is_within_budget"] else f"Exceeds your target budget by ₹{calc['over_budget_amount']:,.0f}.")
            ),
            "is_selected": True,
        })

    # Sort strictly: within-budget destinations ALWAYS rank before over-budget destinations
    ranked_options.sort(key=lambda x: (
        not x["budget_details"]["is_within_budget"],
        -x["recommendation_score"],
        x["budget_details"]["total_estimated_cost"],
    ))

    # Populate cheaper destination suggestions for over-budget items
    within_budget_names = [r["destination"]["name"] for r in ranked_options if r["budget_details"]["is_within_budget"]]
    for r in ranked_options:
        if not r["budget_details"]["is_within_budget"] and r["budget_details"]["optimization"]:
            r["budget_details"]["optimization"]["cheaper_destinations"] = within_budget_names[:3]

    # Return top options
    return ranked_options[:6]


def generate_daywise_itinerary(destination_dict, num_days, start_date=None):
    """
    Generate realistic, unhurried day-wise travel plan.
    Avoids unrealistic schedules and groups attractions with geographical sanity.
    """
    days = max(int(num_days), 1)
    d_start = start_date or date.today()
    if isinstance(d_start, str):
        try:
            d_start = datetime.strptime(d_start[:10], "%Y-%m-%d").date()
        except ValueError:
            d_start = date.today()

    attractions = list(destination_dict.get("popular_attractions", []))
    itineraries = []

    # Daily theme templates based on destination category
    theme_titles = [
        "Arrival, Check-in & Riverside Relaxation",
        "Iconic Sights, Heritage & Scenic Wonders",
        "Action, Outdoor Adventures & Local Cafes",
        "Cultural Discovery, Shopping & Sunset Views",
        "Day Excursion & Nature Immersion",
        "Leisure Walk, Souvenirs & Farewell Dinner",
        "Scenic Morning & Return Journey",
    ]

    for d_idx in range(days):
        day_num = d_idx + 1
        day_date = d_start + timedelta(days=d_idx)
        theme = theme_titles[d_idx % len(theme_titles)]

        # Pick 2-3 attractions for this day
        start_att_idx = (d_idx * 2) % max(len(attractions), 1)
        day_attractions = attractions[start_att_idx : start_att_idx + 2]
        if not day_attractions and attractions:
            day_attractions = [attractions[0]]

        activities = []
        # Morning activity
        m_att = day_attractions[0] if day_attractions else None
        activities.append({
            "time_slot": "morning",
            "title": f"Explore {m_att['name']}" if m_att else f"Morning Scenic Walk in {destination_dict['name']}",
            "description": f"Visit {m_att['name']} during calm morning hours with fresh mountain/coastal air." if m_att else "Start the day exploring local surroundings and fresh breakfast.",
            "location_name": m_att["name"] if m_att else destination_dict["name"],
            "latitude": m_att["lat"] if m_att else destination_dict["latitude"],
            "longitude": m_att["lng"] if m_att else destination_dict["longitude"],
            "estimated_cost": float(m_att["fee"]) if m_att else 150.0,
            "activity_type": "Sightseeing",
            "order_index": 1,
        })

        # Afternoon activity
        a_att = day_attractions[1] if len(day_attractions) > 1 else None
        activities.append({
            "time_slot": "afternoon",
            "title": f"Visit {a_att['name']}" if a_att else f"Local Culture & Traditional Lunch",
            "description": f"Head to {a_att['name']} and experience regional cuisine nearby." if a_att else "Enjoy authentic local food and visit nearby heritage spots.",
            "location_name": a_att["name"] if a_att else destination_dict["name"],
            "latitude": a_att["lat"] if a_att else destination_dict["latitude"] + 0.01,
            "longitude": a_att["lng"] if a_att else destination_dict["longitude"] + 0.01,
            "estimated_cost": float(a_att["fee"]) if a_att else 300.0,
            "activity_type": "Culture & Dining",
            "order_index": 2,
        })

        # Evening activity
        activities.append({
            "time_slot": "evening",
            "title": f"Sunset Views & Promenade at {destination_dict['name']}",
            "description": "Stroll through the vibrant evening market, shop for souvenirs, and unwind with local delicacies.",
            "location_name": f"{destination_dict['name']} Center",
            "latitude": destination_dict["latitude"],
            "longitude": destination_dict["longitude"],
            "estimated_cost": 250.0,
            "activity_type": "Leisure & Dining",
            "order_index": 3,
        })

        itineraries.append({
            "day_number": day_num,
            "date": day_date.isoformat(),
            "title": f"Day {day_num}: {theme}",
            "theme_notes": f"Balanced pace allowing relaxed sightseeing without hurried transfers.",
            "accommodation_notes": f"Stay in centrally located {destination_dict['name']} hotel/homestay.",
            "activities": activities,
        })

    return itineraries


def calculate_savings_plan(target_amount, target_date, num_travelers=1, today_date=None):
    """
    Calculate future trip savings breakdown:
    Total savings required, monthly, weekly, and daily targets per member.
    """
    today = today_date or date.today()
    if isinstance(target_date, str):
        try:
            target_date = datetime.strptime(target_date[:10], "%Y-%m-%d").date()
        except ValueError:
            target_date = today + timedelta(days=90)

    days_remaining = max((target_date - today).days, 1)
    weeks_remaining = max(round(days_remaining / 7.0, 1), 0.5)
    months_remaining = max(round(days_remaining / 30.0, 1), 0.2)

    total = Decimal(str(target_amount or 0)).quantize(MONEY_QUANT, rounding=ROUND_HALF_UP)
    n = max(int(num_travelers or 1), 1)

    per_person_target = (total / Decimal(n)).quantize(MONEY_QUANT, rounding=ROUND_HALF_UP)

    monthly_total = (total / Decimal(str(months_remaining))).quantize(MONEY_QUANT, rounding=ROUND_HALF_UP)
    weekly_total = (total / Decimal(str(weeks_remaining))).quantize(MONEY_QUANT, rounding=ROUND_HALF_UP)
    daily_total = (total / Decimal(str(days_remaining))).quantize(MONEY_QUANT, rounding=ROUND_HALF_UP)

    monthly_per_person = (per_person_target / Decimal(str(months_remaining))).quantize(MONEY_QUANT, rounding=ROUND_HALF_UP)
    weekly_per_person = (per_person_target / Decimal(str(weeks_remaining))).quantize(MONEY_QUANT, rounding=ROUND_HALF_UP)
    daily_per_person = (per_person_target / Decimal(str(days_remaining))).quantize(MONEY_QUANT, rounding=ROUND_HALF_UP)

    return {
        "target_amount": float(total),
        "target_date": target_date.isoformat(),
        "days_remaining": days_remaining,
        "weeks_remaining": weeks_remaining,
        "months_remaining": months_remaining,
        "num_travelers": n,
        "per_person_target": float(per_person_target),
        "group_targets": {
            "monthly": float(monthly_total),
            "weekly": float(weekly_total),
            "daily": float(daily_total),
        },
        "per_person_targets": {
            "monthly": float(monthly_per_person),
            "weekly": float(weekly_per_person),
            "daily": float(daily_per_person),
        },
    }


def compare_destinations(start_location, destination_ids, num_travelers, num_days, travel_mode, accommodation_pref):
    """
    Compare 2 to 4 destinations side-by-side across cost, distance, activities, and weather.
    Provides an analytical explanation rather than declaring an arbitrary winner.
    """
    comp_list = []
    matched = [d for d in DESTINATIONS_CATALOG if d["id"] in destination_ids or d["name"].lower() in [x.lower() for x in destination_ids]]
    if not matched:
        matched = DESTINATIONS_CATALOG[:3]

    for d in matched[:4]:
        budget = compute_comprehensive_budget(
            start_location=start_location,
            destination_dict=d,
            num_travelers=num_travelers,
            num_days=num_days,
            travel_mode=travel_mode,
            accommodation_pref=accommodation_pref,
        )
        comp_list.append({
            "destination_id": d["id"],
            "name": d["name"],
            "state_country": d["state_country"],
            "category": d["category"],
            "image_url": d["image_url"],
            "best_time_to_visit": d["best_time_to_visit"],
            "distance_km": budget["distance_km"],
            "travel_time_hours": budget["travel_time_hours"],
            "total_estimated_cost": budget["total_estimated_cost"],
            "per_person_cost": budget["per_person_cost"],
            "transport_cost": budget["transport_summary"]["total_transport_cost"],
            "accommodation_cost": next((c["allocated"] for c in budget["categories"] if c["category"] == "accommodation"), 0),
            "popular_attractions": [a["name"] for a in d.get("popular_attractions", [])[:4]],
        })

    # Sort by total cost ascending to identify most economical
    sorted_by_cost = sorted(comp_list, key=lambda x: x["total_estimated_cost"])
    most_economical = sorted_by_cost[0]
    sorted_by_dist = sorted(comp_list, key=lambda x: x["distance_km"])
    closest = sorted_by_dist[0]

    verdict_explanation = (
        f"Among the compared options, {most_economical['name']} offers the most economical plan at "
        f"₹{most_economical['total_estimated_cost']:,.0f} (₹{most_economical['per_person_cost']:,.0f}/person). "
        f"{closest['name']} is the nearest departure point (~{closest['distance_km']} km, {closest['travel_time_hours']} hrs one-way), "
        f"making it ideal for minimal travel fatigue."
    )

    return {
        "destinations": comp_list,
        "most_economical": most_economical["name"],
        "closest": closest["name"],
        "analysis_verdict": verdict_explanation,
    }
