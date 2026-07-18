import { CivicIssue } from './types';

export const NEPAL_CENTER = {
  lat: 27.7172,
  lng: 85.3240
};

export const BUTWAL_CENTER = {
  lat: 27.7006,
  lng: 83.4484
};

// Map Seattle alias to national Nepal center
export const SEATTLE_CENTER = NEPAL_CENTER;

export const MOCK_ISSUES: CivicIssue[] = [
  // ================= KATHMANDU VALLEY HOTSPOTS =================
  {
    id: "ktm-issue-1",
    title: "Major Pothole & Cave-in near Durbar Marg",
    description: "A large asphalt cave-in has opened near the main intersection of Durbar Marg. Extremely hazardous for two-wheelers and leading to gridlocks during peak hours.",
    category: 'Road',
    status: 'In Progress',
    wardNumber: 1,
    latitude: 27.7120,
    longitude: 85.3120,
    landmarkText: "Durbar Marg main intersection, Kathmandu",
    imageUrl: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&q=80&w=400",
    upvotes: 180,
    createdAt: "2026-07-16T14:30:00Z",
    trackingToken: "KTM-2026-W01-0851",
    assignedTeam: "Kathmandu Metro Road Division Unit A",
    officialResponse: "Excavation and filling crews have been dispatched. Expected repair completion within 24 hours."
  },
  {
    id: "ktm-issue-2",
    title: "Clogged Sewer Main Flooding Thamel Streets",
    description: "Severe monsoon clogging near Thamel Galkopakha has caused sewer backup, flooding the pedestrian lanes with black wastewater and releasing toxic fumes.",
    category: 'Drainage',
    status: 'Submitted',
    wardNumber: 26,
    latitude: 27.7185,
    longitude: 85.3190,
    landmarkText: "Pedestrian street near Galkopakha, Thamel, Kathmandu",
    imageUrl: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&q=80&w=400",
    upvotes: 120,
    createdAt: "2026-07-17T09:12:00Z",
    trackingToken: "KTM-2026-W26-1024",
    assignedTeam: "KMC Sanitation Department Team B",
    officialResponse: "High-pressure jetting machine scheduled to arrive tomorrow morning to clear the blockages."
  },
  {
    id: "ktm-issue-3",
    title: "Overloaded NEA Transformer Sparking near Chabahil",
    description: "The distribution transformer near Chabahil Chowk has been constantly humming, sparking, and dripping insulating oil. Local residents fear a major fire hazard.",
    category: 'Electricity',
    status: 'Under Review',
    wardNumber: 7,
    latitude: 27.7210,
    longitude: 85.3340,
    landmarkText: "Chabahil Chowk near local commercial market, Kathmandu",
    imageUrl: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&q=80&w=400",
    upvotes: 150,
    createdAt: "2026-07-17T08:15:00Z",
    trackingToken: "KTM-2026-W07-0419",
    assignedTeam: "NEA Baneshwor-Chabahil Center Crew",
    officialResponse: "Emergency inspection team is evaluating load relief measures and scheduling transformer replacements."
  },
  {
    id: "lalitpur-issue-1",
    title: "Broken Khanepani Pipeline Flooding Jawalakhel",
    description: "Main drinking water pipeline ruptured beneath the pavement, pouring millions of liters of clean water into the street while local households go dry.",
    category: 'Water',
    status: 'In Progress',
    wardNumber: 5,
    latitude: 27.6710,
    longitude: 85.3210,
    landmarkText: "Opposite Jawalakhel Zoo main entry, Lalitpur",
    imageUrl: "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&q=80&w=400",
    upvotes: 110,
    createdAt: "2026-07-17T10:00:00Z",
    trackingToken: "LPT-2026-W05-0982",
    assignedTeam: "Lalitpur Khanepani Repair Unit 3",
    officialResponse: "Inlet valve closed. Welders are currently patching the main pressure pipe."
  },

  // ================= POKHARA LAKESIDE & CITY HOTSPOTS =================
  {
    id: "pkr-issue-1",
    title: "Clogged Storm Drains Flooding Lakeside Road",
    description: "Severe blockage in storm drainage system near Lakeside Ward 6. Heavy rainfall accumulates up to knee-height, disrupting tourist flows and local shops.",
    category: 'Drainage',
    status: 'Submitted',
    wardNumber: 6,
    latitude: 28.2160,
    longitude: 83.9570,
    landmarkText: "Lakeside Street No. 4 intersection, Pokhara",
    imageUrl: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&q=80&w=400",
    upvotes: 160,
    createdAt: "2026-07-15T09:45:00Z",
    trackingToken: "PKR-2026-W06-0122",
    assignedTeam: "Pokhara Metropolitan Drainage Unit",
    officialResponse: "Siltation extraction crew assigned. Scheduled for cleanout within 48 hours."
  },
  {
    id: "pkr-issue-2",
    title: "High Voltage Cable Sagging Over Road",
    description: "Three-phase electric transmission wires have sagged dangerously low over Mahendrapul market street. Buses and high vehicles are at extreme risk of contact.",
    category: 'Electricity',
    status: 'Under Review',
    wardNumber: 9,
    latitude: 28.2250,
    longitude: 83.9850,
    landmarkText: "Mahendrapul commercial district, Pokhara",
    imageUrl: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&q=80&w=400",
    upvotes: 105,
    createdAt: "2026-07-17T06:30:00Z",
    trackingToken: "PKR-2026-W09-0210",
    assignedTeam: "NEA Pokhara Center Maintenance",
    officialResponse: "Awaiting NEA heavy bucket truck arrival. Immediate warning signs installed."
  },

  // ================= BUTWAL LUMBINI HOTSPOTS =================
  {
    id: "btl-issue-1",
    title: "NEA Transformer Trip & Line Outage",
    description: "NEA transformer tripped near Golpark Chowk. Entire line has been shut down since 8 AM. Severe spark was observed before failure.",
    category: 'Electricity',
    status: 'Resolved',
    wardNumber: 3,
    latitude: 27.7052,
    longitude: 83.4541,
    landmarkText: "Near Golpark Chowk, Ward 3, Butwal",
    imageUrl: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&q=80&w=400",
    upvotes: 90,
    createdAt: "2026-07-16T14:30:00Z",
    trackingToken: "BTL-2026-W03-0851",
    assignedTeam: "NEA Butwal Center Crew A",
    officialResponse: "Faulty breaker replaced and insulator swap completed. Grid power successfully restored."
  },
  {
    id: "btl-issue-2",
    title: "Deep Pothole Crater on Siddhartha Highway",
    description: "Massive crater on Siddhartha Highway lane near Traffic Chowk. Extremely risky for motorbikes and causing major traffic blockages.",
    category: 'Road',
    status: 'In Progress',
    wardNumber: 6,
    latitude: 27.6980,
    longitude: 83.4660,
    landmarkText: "Siddhartha Highway stretch, Traffic Chowk, Ward 6, Butwal",
    imageUrl: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&q=80&w=400",
    upvotes: 140,
    createdAt: "2026-07-17T08:15:00Z",
    trackingToken: "BTL-2026-W06-0419",
    assignedTeam: "Ward 6 Road Maintenance Unit",
    officialResponse: "Cold-mix asphalt patching team has initiated repairs on the primary craters."
  },
  {
    id: "btl-issue-3",
    title: "Devinagar Main Water pipeline Leakage",
    description: "Khanepani pipeline rupture under the road causing heavy water wastage and flooded streets near Devinagar. Muddy drinking water coming out of household taps.",
    category: 'Water',
    status: 'Under Review',
    wardNumber: 11,
    latitude: 27.6850,
    longitude: 83.4500,
    landmarkText: "Devinagar near Siddhartha School, Ward 11, Butwal",
    imageUrl: "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&q=80&w=400",
    upvotes: 80,
    createdAt: "2026-07-17T10:00:00Z",
    trackingToken: "BTL-2026-W11-0982",
    assignedTeam: "Butwal Khanepani Board Team B",
    officialResponse: "Site inspected. Excavator has been scheduled to locate and repair the ruptured joint."
  },

  // ================= BIRATNAGAR HOTSPOT =================
  {
    id: "brt-issue-1",
    title: "Open Drainage Slab Collapse on Main Road",
    description: "Concrete slab over the main roadside drainage canal has collapsed. Creating a giant open 6-foot pit right in front of the commercial market lane.",
    category: 'Drainage',
    status: 'Submitted',
    wardNumber: 3,
    latitude: 26.4560,
    longitude: 87.2800,
    landmarkText: "Opposite Bhatbhateni Supermarket, Biratnagar",
    imageUrl: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&q=80&w=400",
    upvotes: 115,
    createdAt: "2026-07-16T11:00:00Z",
    trackingToken: "BRT-2026-W03-0103",
    assignedTeam: "Biratnagar Sub-Metro Civil Works Division",
    officialResponse: "Barricaded temporarily. Cast-concrete replacement slabs are being prepared."
  },

  // ================= BHARATPUR HOTSPOT =================
  {
    id: "bht-issue-1",
    title: "Damaged Central Traffic Barrier Hazard",
    description: "Central concrete lane divider has been knocked out of place into the high-speed oncoming lane, causing severe blind-spot collision risks.",
    category: 'Road',
    status: 'Submitted',
    wardNumber: 10,
    latitude: 27.6890,
    longitude: 84.4410,
    landmarkText: "Chaubiskoti main junction stretch, Bharatpur",
    imageUrl: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&q=80&w=400",
    upvotes: 95,
    createdAt: "2026-07-17T05:20:00Z",
    trackingToken: "BHT-2026-W10-0442",
    assignedTeam: "Bharatpur Metro Traffic Management Team",
    officialResponse: "En-route to reposition the dislodged concrete dividers and attach safety reflectors."
  }
];
