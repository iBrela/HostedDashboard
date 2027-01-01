// Saved key -> name shown to staff. The keys match app/categories.py in the backend.
const JOB_CATEGORIES = {
  ac_repair: "A/C Repair Services",
  appliance_repair: "Appliance Repair",
  cleaning: "Cleaning Solution",
  beauty: "Beauty and Wellness",
  moving: "Shifting",
  mens_care: "Men's Care and Salon",
  health_care: "Health and Care",
  gadget_repair: "Electronics and Gadget Repair",
  electric_plumbing: "Electric and Plumbing",
  pest_control: "Pest Control",
  driver: "Driver Service",
  car_care: "Car Care Services",
  travel: "Trips and Travel",
  car_rental: "Car Rental",
  painting: "Painting and Renovation",
  emergency: "Emergency Service",
};

export const categoryName = (key) => JOB_CATEGORIES[key] || key;

export default JOB_CATEGORIES;
