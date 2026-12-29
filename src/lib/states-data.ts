import { VILLAGES } from "./data";
import type { Village } from "./types";

export interface StateDistrictPreset {
  id: string;
  label: string;
  demoDistricts: Village[];
}

export const STATE_DISTRICT_PRESETS: StateDistrictPreset[] = [
  {
    id: "telangana",
    label: "Telangana",
    demoDistricts: VILLAGES,
  },
  {
    id: "andhra-pradesh",
    label: "Andhra Pradesh",
    demoDistricts: [
      { name: "Guntur", x: 245, y: 280, corridor: "NH-16 Central" },
      { name: "Vijayawada", x: 505, y: 222, corridor: "NH-65 East" },
      { name: "Nellore", x: 422, y: 256, corridor: "NH-16 South" },
      { name: "Tirupati", x: 495, y: 122, corridor: "NH-71 South" },
      { name: "Kurnool", x: 372, y: 74, corridor: "NH-44 North" },
      { name: "Anantapur", x: 175, y: 196, corridor: "NH-44 West" },
      { name: "Rajahmundry", x: 250, y: 132, corridor: "NH-16 East" },
      { name: "Visakhapatnam", x: 608, y: 252, corridor: "NH-16 Coast" },
    ],
  },
  {
    id: "maharashtra",
    label: "Maharashtra",
    demoDistricts: [
      { name: "Pune", x: 245, y: 280, corridor: "NH-48 West" },
      { name: "Nashik", x: 505, y: 222, corridor: "NH-60 North" },
      { name: "Solapur", x: 422, y: 256, corridor: "NH-65 South" },
      { name: "Nagpur", x: 495, y: 122, corridor: "NH-44 East" },
      { name: "Kolhapur", x: 372, y: 74, corridor: "NH-48 South" },
      { name: "Satara", x: 175, y: 196, corridor: "NH-48 West" },
      { name: "Chh. Sambhajinagar", x: 250, y: 132, corridor: "NH-52 Central" },
      { name: "Amravati", x: 608, y: 252, corridor: "NH-53 East" },
    ],
  },
  {
    id: "tamil-nadu",
    label: "Tamil Nadu",
    demoDistricts: [
      { name: "Madurai", x: 245, y: 280, corridor: "NH-44 Central" },
      { name: "Coimbatore", x: 505, y: 222, corridor: "NH-544 West" },
      { name: "Salem", x: 422, y: 256, corridor: "NH-44 North" },
      { name: "Thanjavur", x: 495, y: 122, corridor: "NH-83 East" },
      { name: "Trichy", x: 372, y: 74, corridor: "NH-38 Central" },
      { name: "Tirunelveli", x: 175, y: 196, corridor: "NH-44 South" },
      { name: "Vellore", x: 250, y: 132, corridor: "NH-48 North" },
      { name: "Erode", x: 608, y: 252, corridor: "NH-544 East" },
    ],
  },
  {
    id: "karnataka",
    label: "Karnataka",
    demoDistricts: [
      { name: "Mysuru", x: 245, y: 280, corridor: "NH-275 South" },
      { name: "Mandya", x: 505, y: 222, corridor: "NH-275 Central" },
      { name: "Hassan", x: 422, y: 256, corridor: "NH-75 West" },
      { name: "Belagavi", x: 495, y: 122, corridor: "NH-48 North" },
      { name: "Hubballi", x: 372, y: 74, corridor: "NH-48 NW" },
      { name: "Kalaburagi", x: 175, y: 196, corridor: "NH-50 NE" },
      { name: "Shivamogga", x: 250, y: 132, corridor: "NH-69 Central" },
      { name: "Udupi", x: 608, y: 252, corridor: "NH-66 Coast" },
    ],
  },
  {
    id: "kerala",
    label: "Kerala",
    demoDistricts: [
      { name: "Thrissur", x: 245, y: 280, corridor: "NH-544 Central" },
      { name: "Palakkad", x: 505, y: 222, corridor: "NH-544 East" },
      { name: "Kozhikode", x: 422, y: 256, corridor: "NH-66 North" },
      { name: "Kottayam", x: 495, y: 122, corridor: "MC Road" },
      { name: "Alappuzha", x: 372, y: 74, corridor: "NH-66 Coast" },
      { name: "Kollam", x: 175, y: 196, corridor: "NH-66 South" },
      { name: "Kannur", x: 250, y: 132, corridor: "NH-66 NW" },
      { name: "Wayanad", x: 608, y: 252, corridor: "NH-766 Hills" },
    ],
  },
  {
    id: "uttar-pradesh",
    label: "Uttar Pradesh",
    demoDistricts: [
      { name: "Varanasi", x: 245, y: 280, corridor: "NH-19 East" },
      { name: "Lucknow", x: 505, y: 222, corridor: "NH-27 Central" },
      { name: "Prayagraj", x: 422, y: 256, corridor: "NH-19 South" },
      { name: "Gorakhpur", x: 495, y: 122, corridor: "NH-27 NE" },
      { name: "Jhansi", x: 372, y: 74, corridor: "NH-44 South" },
      { name: "Agra", x: 175, y: 196, corridor: "NH-19 West" },
      { name: "Kanpur", x: 250, y: 132, corridor: "NH-19 Central" },
      { name: "Ayodhya", x: 608, y: 252, corridor: "NH-27 East" },
    ],
  },
];

export function getStatePreset(stateId: string): StateDistrictPreset {
  return (
    STATE_DISTRICT_PRESETS.find((s) => s.id === stateId) ??
    STATE_DISTRICT_PRESETS[0]
  );
}
