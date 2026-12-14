/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.seed;

import com.prabha.landmarks.config.AppProperties;
import com.prabha.landmarks.property.Enums.*;
import com.prabha.landmarks.property.Property;
import com.prabha.landmarks.property.PropertyImage;
import com.prabha.landmarks.property.PropertyRepository;
import com.prabha.landmarks.settings.SettingsService;
import com.prabha.landmarks.user.Role;
import com.prabha.landmarks.user.User;
import com.prabha.landmarks.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

/** Creates the Super Admin, default settings and (optionally) a showcase catalogue on first start. */
@Component
public class DataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository users;
    private final PropertyRepository properties;
    private final SettingsService settings;
    private final PasswordEncoder encoder;
    private final AppProperties props;

    public DataSeeder(UserRepository users, PropertyRepository properties, SettingsService settings,
                      PasswordEncoder encoder, AppProperties props) {
        this.users = users;
        this.properties = properties;
        this.settings = settings;
        this.encoder = encoder;
        this.props = props;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seedAdmin();
        settings.putIfAbsent(SettingsService.NOTIFICATION_EMAIL, props.admin().email());
        settings.putIfAbsent(SettingsService.CONTACT_EMAIL, props.admin().email());
        settings.putIfAbsent(SettingsService.CONTACT_PHONE, "+91 96666 99318");
        settings.putIfAbsent(SettingsService.WHATSAPP_NUMBER, "919666699318");
        settings.putIfAbsent(SettingsService.OFFICE_ADDRESS, "Dwaraka Nagar, Gajularamaram, Hyderabad, Telangana 500055");
        settings.putIfAbsent(SettingsService.OFFICE_HOURS, "Mon - Sat, 9:30 AM - 7:00 PM");
        settings.putIfAbsent(SettingsService.CUSTOMER_CONFIRMATION, "true");
        // SMS OTP needs an MSG91 account; until then customers sign in with mobile + email.
        settings.putIfAbsent(SettingsService.OTP_REQUIRED, "false");
        if (props.seed().demoData() && properties.count() == 0) {
            seedProperties();
        }
    }

    private void seedAdmin() {
        String email = props.admin().email().trim().toLowerCase();
        var existing = users.findByEmailIgnoreCase(email);
        if (existing.isPresent()) {
            User admin = existing.get();
            String pwd = props.admin().password();
            if (props.admin().resetPassword() && pwd != null && !pwd.isBlank()
                    && (admin.getPasswordHash() == null || !encoder.matches(pwd, admin.getPasswordHash()))) {
                if (pwd.length() < 10) {
                    log.error("ADMIN_RESET_PASSWORD is on but ADMIN_PASSWORD is shorter than 10 characters; password NOT changed.");
                    return;
                }
                admin.setPasswordHash(encoder.encode(pwd));
                users.save(admin);
                log.warn("Super Admin password for {} was reset from ADMIN_PASSWORD. Set ADMIN_RESET_PASSWORD back to false.", email);
            }
            return;
        }
        User admin = new User();
        admin.setFullName(props.admin().name());
        admin.setEmail(email);
        admin.setRole(Role.SUPER_ADMIN);
        admin.setPasswordHash(encoder.encode(props.admin().password()));
        users.save(admin);
        log.info("Super Admin account created for {}", email);
    }

    // ------------------------------------------------------------------ demo

    private static String u(String id) {
        return "https://images.unsplash.com/photo-" + id + "?auto=format&fit=crop&w=1800&q=80";
    }

    private static final String LIVING_1 = u("1600607687939-ce8a6c25118c");
    private static final String KITCHEN_1 = u("1600566753190-17f0baa2a6c3");
    private static final String LIVING_2 = u("1502672260266-1c1ef2d93688");
    private static final String LIVING_3 = u("1560448204-e02f11c3d0e2");
    private static final String LIVING_4 = u("1586023492125-27b2c045efd7");
    private static final String BED_1 = u("1600210492486-724fe5c67fb0");
    private static final String BED_2 = u("1505691938895-1758d7feb511");
    private static final String LIVING_5 = u("1522708323590-d24dbb6b0267");
    private static final String INTERIOR_6 = u("1600573472550-8090b5e0745e");
    private static final String KITCHEN_2 = u("1600607687939-ce8a6c25118c");
    private static final String LIVING_7 = u("1484154218962-a197022b5858");
    private static final String BATH_1 = u("1600566753086-00f18fb6b3ea");
    private static final String HOUSE_1 = u("1600596542815-ffad4c1539a9");
    private static final String HOUSE_2 = u("1600585154340-be6161a56a0c");
    private static final String HOUSE_3 = u("1512917774080-9991f1c4c750");
    private static final String VILLA_POOL_2 = u("1613490493576-7fde63acd811");
    private static final String HOUSE_4 = u("1564013799919-ab600027ffc6");
    private static final String HOUSE_5 = u("1580587771525-78b9dba3b914");
    private static final String HOUSE_6 = u("1600047509807-ba8f99d2cdde");
    private static final String HOUSE_7 = u("1570129477492-45c003edd2be");
    private static final String TOWER_1 = u("1545324418-cc1a3fa10c00");
    private static final String TOWERS = u("1486406146926-c627a92ad1ab");
    private static final String OFFICE_1 = u("1497366216548-37526070297c");
    private static final String OFFICE_2 = u("1497366811353-6870744d04b2");
    private static final String OFFICE_3 = u("1497215728101-856f4ea42174");
    private static final String OFFICE_4 = u("1554995207-c18c203602cb");
    private static final String OFFICE_5 = u("1604014237800-1c9102c219da");
    private static final String RETAIL_2 = u("1441986300917-64674bd600d8");
    private static final String BUILDING_2 = u("1582268611958-ebfd161ef9cf");
    private static final String FIELD_1 = u("1500382017468-9049fed747ef");
    private static final String FIELD_2 = u("1464226184884-fa280b87c399");
    private static final String LANDSCAPE = u("1501785888041-af3ef285b470");

    private static final String L_APT_NIGHT = "/images/apartment-night.webp";
    private static final String L_VILLA_POOL = "/images/villa-pool.webp";
    private static final String L_PLOTS = "/images/open-plots.webp";
    private static final String L_APT_COMPLEX = "/images/apartment-complex.webp";
    private static final String L_RETAIL = "/images/retail-shops.webp";
    private static final String L_OFFICE = "/images/office-space.webp";

    private void seedProperties() {
        List<Property> list = List.of(
                // ======================= SALES =======================
                sale(Category.RESIDENTIAL, "APARTMENT", "Prabha Skyline Residences - 3 BHK", "Kokapet",
                        "16800000", "1865", AreaUnit.SQFT, true, p -> {
                            p.setDescription("Sky-facing 3 BHK homes in a 32-storey gated tower minutes from the Financial District and Outer Ring Road. "
                                    + "Large sun decks, three-side open layouts and a 45,000 sq ft clubhouse make everyday living feel like a retreat.");
                            rooms(p, 3, 3, 2);
                            p.setFloors(32); p.setFloorNumber(18); p.setFacing("East");
                            p.setConstructionStatus(ConstructionStatus.UNDER_CONSTRUCTION);
                            p.setPossessionDate(LocalDate.of(2027, 12, 31));
                            p.setBuiltUpArea(new BigDecimal("1865"));
                            p.setParking("2 covered");
                            approvals(p, "RERA", "HMDA approved, RERA registered", "P02400004521", "P02400004521");
                            p.setAmenities(set("Gated Community", "24x7 Security", "Clubhouse", "Swimming Pool", "Gymnasium",
                                    "Children's Play Area", "Power Backup", "Lift", "Covered Parking", "Jogging Track"));
                            p.setHighlights(list("5 min to Financial District", "45,000 sq ft clubhouse", "Bank loan approved by leading banks"));
                        }, L_APT_NIGHT, LIVING_1, KITCHEN_1, BED_1, BATH_1, L_APT_COMPLEX),
                sale(Category.RESIDENTIAL, "VILLA", "The Grand Teak Villa - 4 BHK with Pool", "Tellapur",
                        "42500000", "4200", AreaUnit.SQFT, true, p -> {
                            p.setDescription("A contemporary triplex villa with a private pool, landscaped lawn and double-height living room. "
                                    + "Set in a gated enclave of 48 villas with clubhouse, tennis court and 24x7 security, close to top international schools.");
                            rooms(p, 4, 5, 3);
                            p.setFloors(3); p.setFacing("North-East");
                            p.setPlotArea(new BigDecimal("400")); p.setPlotDimensions("40 ft x 90 ft");
                            p.setBuiltUpArea(new BigDecimal("4200"));
                            p.setConstructionStatus(ConstructionStatus.READY_TO_MOVE);
                            p.setParking("3 covered"); p.setFurnishing(Furnishing.SEMI_FURNISHED);
                            approvals(p, "HMDA", "HMDA approved layout", "HMDA/LP/0245/2023", null);
                            p.setAmenities(set("Gated Community", "Swimming Pool", "Clubhouse", "Landscaped Gardens", "24x7 Security",
                                    "Power Backup", "Modular Kitchen", "Vastu Compliant", "CCTV Surveillance"));
                            p.setHighlights(list("Private swimming pool", "Ready to move", "Vastu compliant"));
                        }, L_VILLA_POOL, VILLA_POOL_2, HOUSE_2, LIVING_4, KITCHEN_2, BED_2),
                sale(Category.RESIDENTIAL, "OPEN_PLOT", "Green Meadows - DTCP Approved Open Plots", "Shadnagar",
                        "3200000", "200", AreaUnit.SQYD, true, p -> {
                            p.setDescription("Clear-title residential plots in a fully developed, gated layout on the Bengaluru Highway. "
                                    + "40 ft and 33 ft black-top roads, underground drainage, avenue plantation and electricity to every plot. Ideal for building your home or long-term investment.");
                            p.setPlotArea(new BigDecimal("200")); p.setPlotDimensions("30 ft x 60 ft"); p.setFacing("East");
                            approvals(p, "DTCP", "DTCP approved layout, LRS not required", "DTCP/LP/112/2024", null);
                            p.setDocumentationDetails("Clear title, link documents for 30 years, encumbrance certificate available, spot registration.");
                            p.setAmenities(set("Gated Community", "Black Top Roads", "Underground Drainage", "Avenue Plantation",
                                    "Compound Wall", "Street Lights", "Electricity Connection", "Children's Play Area"));
                            p.setHighlights(list("DTCP approved", "Spot registration", "On Bengaluru Highway"));
                        }, L_PLOTS, FIELD_1, LANDSCAPE, FIELD_2, HOUSE_7),
                sale(Category.RESIDENTIAL, "FLAT", "Orchid Heights - Ready 2 BHK Flat", "Kondapur",
                        "9200000", "1250", AreaUnit.SQFT, false, p -> {
                            p.setDescription("Bright, well-ventilated 2 BHK on a high floor with an open kitchen and two balconies. "
                                    + "Walking distance to Botanical Garden, schools and Hitech City offices.");
                            rooms(p, 2, 2, 2);
                            p.setFloors(12); p.setFloorNumber(9); p.setFacing("West"); p.setAgeYears(3);
                            p.setConstructionStatus(ConstructionStatus.READY_TO_MOVE);
                            p.setParking("1 covered"); p.setFurnishing(Furnishing.SEMI_FURNISHED);
                            approvals(p, "GHMC", "GHMC approved building", "GHMC/BP/2019/8821", null);
                            p.setAmenities(set("Lift", "Power Backup", "24x7 Water Supply", "Covered Parking", "Gymnasium", "Intercom"));
                            p.setHighlights(list("Ready to move", "Near Hitech City", "Two balconies"));
                        }, L_APT_COMPLEX, LIVING_2, KITCHEN_1, BED_1, BATH_1),
                sale(Category.RESIDENTIAL, "AGRICULTURAL_LAND", "Sunrise Farmland - 2 Acres near Shankarpally", "Shankarpally",
                        "14000000", "2", AreaUnit.ACRE, false, p -> {
                            p.setDescription("Fertile red-soil farmland with a working borewell and mango plantation, 6 km from the Shankarpally ORR exit. "
                                    + "A strong long-term investment in Hyderabad's fastest-growing western corridor.");
                            p.setPlotArea(new BigDecimal("2")); p.setFacing("North");
                            approvals(p, "Other", "Patta land with pass book", null, null);
                            p.setDocumentationDetails("Dharani-registered, clear pass book, no disputes.");
                            p.setAmenities(set("Electricity Connection", "Compound Wall", "Main Road Facing"));
                            p.setHighlights(list("Borewell and mango trees", "Near ORR exit", "Clear pass book"));
                        }, FIELD_1, FIELD_2, LANDSCAPE, L_PLOTS, HOUSE_6),
                sale(Category.RESIDENTIAL, "INDEPENDENT_HOUSE", "Lakeview Independent House - 3 BHK", "Manikonda",
                        "13500000", "2100", AreaUnit.SQFT, false, p -> {
                            p.setDescription("G+1 independent house with a rooftop terrace garden and car porch, on a quiet 30 ft road near the Manikonda lake promenade.");
                            rooms(p, 3, 3, 2);
                            p.setFloors(2); p.setFacing("East"); p.setAgeYears(5);
                            p.setPlotArea(new BigDecimal("167")); p.setPlotDimensions("30 ft x 50 ft");
                            p.setConstructionStatus(ConstructionStatus.READY_TO_MOVE); p.setParking("Car porch");
                            approvals(p, "GHMC", "GHMC building permission", null, null);
                            p.setAmenities(set("24x7 Water Supply", "Power Backup", "Vastu Compliant", "Modular Kitchen"));
                            p.setHighlights(list("Terrace garden", "Vastu compliant", "Near lake promenade"));
                        }, HOUSE_4, HOUSE_5, LIVING_3, KITCHEN_2, BED_2),
                sale(Category.RESIDENTIAL, "OPEN_PLOT", "Emerald County - HMDA Plots near Airport", "Shamshabad",
                        "5800000", "267", AreaUnit.SQYD, false, p -> {
                            p.setDescription("Premium HMDA-approved plots with a grand entrance arch, clubhouse and 100% Vastu layout, 10 minutes from Rajiv Gandhi International Airport.");
                            p.setPlotArea(new BigDecimal("267")); p.setPlotDimensions("40 ft x 60 ft"); p.setFacing("North");
                            approvals(p, "HMDA", "HMDA final layout approval, RERA registered", "HMDA/FLP/77/2024", "P01100007812");
                            p.setAmenities(set("Gated Community", "Clubhouse", "Black Top Roads", "Underground Drainage",
                                    "Avenue Plantation", "Street Lights", "Vastu Compliant"));
                            p.setHighlights(list("HMDA + RERA", "10 min to airport", "Clubhouse in layout"));
                        }, L_PLOTS, LANDSCAPE, FIELD_2, FIELD_1, HOUSE_3),
                sale(Category.COMMERCIAL, "SHOP", "High-Street Retail Shop - Madhapur", "Madhapur",
                        "11500000", "650", AreaUnit.SQFT, true, p -> {
                            p.setDescription("Ground-floor double-height retail shop with a 22 ft frontage on the busiest stretch of Madhapur main road. "
                                    + "Pre-leased option available for investors.");
                            p.setBathrooms(1); p.setFloorNumber(0); p.setFacing("Main road");
                            p.setConstructionStatus(ConstructionStatus.READY_TO_MOVE); p.setParking("Visitor parking");
                            approvals(p, "GHMC", "Commercial occupancy certificate", null, null);
                            p.setAmenities(set("Main Road Facing", "Power Backup", "CCTV Surveillance", "Visitor Parking", "Fire Safety"));
                            p.setHighlights(list("22 ft frontage", "Double height", "High footfall"));
                        }, L_RETAIL, RETAIL_2, BUILDING_2, TOWERS, OFFICE_4),
                sale(Category.COMMERCIAL, "OFFICE_SPACE", "Prabha Business Square - Grade A Office", "Financial District",
                        "68000000", "5400", AreaUnit.SQFT, false, p -> {
                            p.setDescription("Grade A office floor plate in a LEED Gold certified tower with floor-to-ceiling glazing, "
                                    + "high-speed elevators and 100% power backup. Ideal for IT and consulting firms.");
                            p.setBathrooms(4); p.setFloors(14); p.setFloorNumber(7);
                            p.setOfficeConfig("Bare shell, 5,400 sq ft carpet, can fit 80 workstations");
                            p.setConstructionStatus(ConstructionStatus.READY_TO_MOVE); p.setParking("6 reserved bays");
                            approvals(p, "GHMC", "Occupancy certificate issued", null, null);
                            p.setAmenities(set("Lift", "Power Backup", "Fire Safety", "Cafeteria", "24x7 Security", "Covered Parking", "Service Lift"));
                            p.setHighlights(list("LEED Gold tower", "80 workstation capacity", "100% power backup"));
                        }, L_OFFICE, OFFICE_1, OFFICE_2, OFFICE_3, TOWERS),
                sale(Category.COMMERCIAL, "COMMERCIAL_SPACE", "Kompally Commercial Building - G+3", "Kompally",
                        "95000000", "12000", AreaUnit.SQFT, false, p -> {
                            p.setDescription("Fully let G+3 commercial building on NH 44 with a showroom ground floor and three office floors. "
                                    + "Stable rental yield with long-term tenants.");
                            p.setBathrooms(8); p.setFloors(4);
                            p.setConstructionStatus(ConstructionStatus.READY_TO_MOVE); p.setParking("Cellar, 20 cars");
                            approvals(p, "HMDA", "HMDA building permission with OC", null, null);
                            p.setAmenities(set("Main Road Facing", "Lift", "Power Backup", "Fire Safety", "Covered Parking", "Loading Bay"));
                            p.setHighlights(list("On NH 44", "Fully tenanted", "Cellar parking"));
                        }, BUILDING_2, TOWER_1, OFFICE_5, L_RETAIL, OFFICE_4),

                // ======================= RENTALS =======================
                rent(Category.RESIDENTIAL, "APARTMENT", "Fully Furnished 3 BHK - My Home Avatar", "Gachibowli",
                        "65000", "1950", true, p -> {
                            p.setDescription("Move-in ready, designer-furnished 3 BHK in a premium gated community with ACs in every room, "
                                    + "modular kitchen with appliances and a view of the central landscaped court.");
                            rooms(p, 3, 3, 2);
                            p.setFloors(30); p.setFloorNumber(14); p.setFacing("East");
                            p.setFurnishing(Furnishing.FULLY_FURNISHED); p.setParking("2 covered");
                            p.setSecurityDeposit(new BigDecimal("390000")); p.setMaintenanceCharges(new BigDecimal("6500"));
                            p.setLeaseDurationMonths(11); p.setAvailableFrom(LocalDate.now().plusDays(10));
                            p.setTenantPreference("Family or working professionals");
                            p.setAmenities(set("Gated Community", "Swimming Pool", "Clubhouse", "Gymnasium", "Air Conditioning",
                                    "Modular Kitchen", "Wardrobes", "Power Backup", "Lift", "24x7 Security"));
                            p.setHighlights(list("Fully furnished", "ACs in all rooms", "Near ISB & DLF"));
                        }, L_APT_NIGHT, LIVING_5, KITCHEN_1, BED_1, BATH_1, LIVING_1),
                rent(Category.RESIDENTIAL, "VILLA", "Garden Villa for Rent - Jubilee Hills", "Jubilee Hills",
                        "275000", "5200", true, p -> {
                            p.setDescription("An elegant 5 BHK villa with a private garden, pool and staff quarters in one of Hyderabad's most prestigious addresses.");
                            rooms(p, 5, 6, 3);
                            p.setFloors(2); p.setFacing("North");
                            p.setFurnishing(Furnishing.SEMI_FURNISHED); p.setParking("4 cars");
                            p.setSecurityDeposit(new BigDecimal("1650000"));
                            p.setLeaseDurationMonths(24); p.setAvailableFrom(LocalDate.now().plusDays(20));
                            p.setTenantPreference("Family / Corporate lease");
                            p.setAmenities(set("Swimming Pool", "Landscaped Gardens", "Power Backup", "24x7 Security",
                                    "CCTV Surveillance", "Modular Kitchen", "Air Conditioning"));
                            p.setHighlights(list("Private pool & garden", "Staff quarters", "Corporate lease welcome"));
                        }, HOUSE_1, VILLA_POOL_2, L_VILLA_POOL, LIVING_4, INTERIOR_6, BED_2),
                rent(Category.RESIDENTIAL, "FLAT", "Cozy 2 BHK Flat near Metro", "Kukatpally",
                        "28000", "1150", false, p -> {
                            p.setDescription("Semi-furnished 2 BHK, 400 m from KPHB metro station, with wardrobes, geyser and a utility balcony. Quiet, family-friendly community.");
                            rooms(p, 2, 2, 1);
                            p.setFloors(6); p.setFloorNumber(3); p.setFacing("North");
                            p.setFurnishing(Furnishing.SEMI_FURNISHED); p.setParking("1 bike, 1 car");
                            p.setSecurityDeposit(new BigDecimal("84000")); p.setMaintenanceCharges(new BigDecimal("2500"));
                            p.setLeaseDurationMonths(11); p.setAvailableFrom(LocalDate.now());
                            p.setTenantPreference("Family");
                            p.setAmenities(set("Lift", "Power Backup", "24x7 Water Supply", "Wardrobes", "Covered Parking"));
                            p.setHighlights(list("400 m to metro", "Immediate possession", "Family friendly"));
                        }, L_APT_COMPLEX, LIVING_2, KITCHEN_2, BED_1, BATH_1),
                rent(Category.RESIDENTIAL, "INDEPENDENT_HOUSE", "Independent House with Terrace - Miyapur", "Miyapur",
                        "35000", "1800", false, p -> {
                            p.setDescription("Entire G+1 independent house with 3 bedrooms, a private terrace and car parking, close to schools and the Miyapur metro depot.");
                            rooms(p, 3, 3, 2);
                            p.setFloors(2); p.setFacing("East");
                            p.setFurnishing(Furnishing.UNFURNISHED); p.setParking("1 car");
                            p.setSecurityDeposit(new BigDecimal("105000"));
                            p.setLeaseDurationMonths(11); p.setAvailableFrom(LocalDate.now().plusDays(5));
                            p.setTenantPreference("Family");
                            p.setAmenities(set("24x7 Water Supply", "Vastu Compliant", "Power Backup"));
                            p.setHighlights(list("Entire house", "Private terrace", "Near schools"));
                        }, HOUSE_7, HOUSE_5, LIVING_3, KITCHEN_2, BED_2),
                rent(Category.RESIDENTIAL, "APARTMENT", "Studio 1 BHK Apartment - Madhapur", "Madhapur",
                        "22000", "650", false, p -> {
                            p.setDescription("Smartly designed, fully furnished 1 BHK for working professionals, walking distance to Hitech City and Inorbit Mall.");
                            rooms(p, 1, 1, 1);
                            p.setFloors(8); p.setFloorNumber(5);
                            p.setFurnishing(Furnishing.FULLY_FURNISHED); p.setParking("Bike");
                            p.setSecurityDeposit(new BigDecimal("66000")); p.setMaintenanceCharges(new BigDecimal("1500"));
                            p.setLeaseDurationMonths(11); p.setAvailableFrom(LocalDate.now());
                            p.setTenantPreference("Working professionals");
                            p.setAmenities(set("Wi-Fi Ready", "Air Conditioning", "Modular Kitchen", "Lift", "Power Backup", "24x7 Security"));
                            p.setHighlights(list("Walk to Hitech City", "Fully furnished", "Wi-Fi ready"));
                        }, TOWER_1, LIVING_7, KITCHEN_1, BED_1, BATH_1),
                rent(Category.RESIDENTIAL, "FLAT", "Premium 4 BHK Sky Flat - Kokapet", "Kokapet",
                        "110000", "3100", true, p -> {
                            p.setDescription("Brand-new 4 BHK on the 28th floor with panoramic lake views, a private lift lobby and a 300 sq ft sun deck.");
                            rooms(p, 4, 4, 3);
                            p.setFloors(40); p.setFloorNumber(28); p.setFacing("North-East");
                            p.setFurnishing(Furnishing.SEMI_FURNISHED); p.setParking("3 covered");
                            p.setSecurityDeposit(new BigDecimal("660000")); p.setMaintenanceCharges(new BigDecimal("12000"));
                            p.setLeaseDurationMonths(11); p.setAvailableFrom(LocalDate.now().plusDays(15));
                            p.setTenantPreference("Family / Corporate lease");
                            p.setAmenities(set("Gated Community", "Swimming Pool", "Clubhouse", "Gymnasium", "Lift",
                                    "Power Backup", "Children's Play Area", "Jogging Track"));
                            p.setHighlights(list("Lake view", "Private lift lobby", "Brand new"));
                        }, L_APT_NIGHT, INTERIOR_6, LIVING_1, KITCHEN_1, BED_2, BATH_1),
                rent(Category.COMMERCIAL, "OFFICE_SPACE", "Plug & Play Office - Hitech City", "Hitech City",
                        "420000", "6000", true, p -> {
                            p.setDescription("Ready-to-move, fully furnished office with 90 workstations, 4 cabins, 2 conference rooms and a pantry. "
                                    + "Start operations from day one.");
                            p.setBathrooms(4); p.setFloors(10); p.setFloorNumber(6);
                            p.setOfficeConfig("90 workstations, 4 cabins, 2 conference rooms, pantry");
                            p.setFurnishing(Furnishing.FULLY_FURNISHED); p.setParking("10 cars");
                            p.setSecurityDeposit(new BigDecimal("2520000")); p.setMaintenanceCharges(new BigDecimal("36000"));
                            p.setLeaseDurationMonths(36); p.setAvailableFrom(LocalDate.now().plusDays(30));
                            p.setTenantPreference("Corporate");
                            p.setAmenities(set("Conference Room", "Pantry", "Reception Area", "Power Backup", "Air Conditioning",
                                    "Lift", "Fire Safety", "Cafeteria", "Wi-Fi Ready"));
                            p.setHighlights(list("90 workstations", "Plug & play", "Metro connectivity"));
                        }, L_OFFICE, OFFICE_1, OFFICE_2, OFFICE_3, OFFICE_5, OFFICE_4),
                rent(Category.COMMERCIAL, "SHOP", "Retail Showroom - Banjara Hills Road No. 1", "Banjara Hills",
                        "180000", "1800", false, p -> {
                            p.setDescription("Premium double-height showroom with a glass facade on Road No. 1, suited to fashion, jewellery and lifestyle brands.");
                            p.setBathrooms(1); p.setFloorNumber(0);
                            p.setFurnishing(Furnishing.UNFURNISHED); p.setParking("Valet / visitor");
                            p.setSecurityDeposit(new BigDecimal("1080000"));
                            p.setLeaseDurationMonths(60); p.setAvailableFrom(LocalDate.now().plusDays(7));
                            p.setTenantPreference("Retail brands");
                            p.setAmenities(set("Main Road Facing", "Power Backup", "CCTV Surveillance", "Visitor Parking", "Fire Safety"));
                            p.setHighlights(list("Glass facade", "Double height", "Prime high street"));
                        }, L_RETAIL, RETAIL_2, BUILDING_2, TOWERS, OFFICE_4),
                rent(Category.COMMERCIAL, "COMMERCIAL_SPACE", "Warehouse-Ready Commercial Space - Shamshabad", "Shamshabad",
                        "350000", "25000", false, p -> {
                            p.setDescription("25,000 sq ft clear-span commercial space with 32 ft height, dock levellers and 24x7 access, near the airport cargo terminal.");
                            p.setBathrooms(4);
                            p.setFurnishing(Furnishing.UNFURNISHED); p.setParking("Truck yard");
                            p.setSecurityDeposit(new BigDecimal("2100000"));
                            p.setLeaseDurationMonths(60); p.setAvailableFrom(LocalDate.now());
                            p.setTenantPreference("Logistics / e-commerce");
                            p.setAmenities(set("Loading Bay", "24x7 Security", "Fire Safety", "Power Backup", "CCTV Surveillance"));
                            p.setHighlights(list("32 ft clear height", "Near airport cargo", "Dock levellers"));
                        }, BUILDING_2, TOWERS, OFFICE_5, TOWER_1, L_RETAIL)
        );
        Instant base = Instant.now();
        for (int i = 0; i < list.size(); i++) {
            Property p = list.get(i);
            p.setCode((p.getDivision() == Division.SALES ? "PLS" : "PLR") + properties.nextCodeSequence());
            p.setPublishedAt(base.minus(i * 7L, ChronoUnit.HOURS));
            p.setViewCount(40 + (i * 37L) % 300);
            properties.save(p);
        }
        log.info("Seeded {} showcase properties", list.size());
    }

    private Property sale(Category c, String type, String title, String locality, String price, String area,
                          AreaUnit unit, boolean featured, java.util.function.Consumer<Property> extra, String... images) {
        Property p = base(Division.SALES, c, type, title, locality, price, area, unit, featured);
        extra.accept(p);
        images(p, images);
        return p;
    }

    private Property rent(Category c, String type, String title, String locality, String rent, String area,
                          boolean featured, java.util.function.Consumer<Property> extra, String... images) {
        Property p = base(Division.RENTALS, c, type, title, locality, rent, area, AreaUnit.SQFT, featured);
        extra.accept(p);
        images(p, images);
        return p;
    }

    private Property base(Division d, Category c, String type, String title, String locality, String price,
                          String area, AreaUnit unit, boolean featured) {
        Property p = new Property();
        p.setDivision(d);
        p.setCategory(c);
        p.setPropertyType(type);
        p.setTitle(title);
        p.setLocality(locality);
        p.setCity("Hyderabad");
        p.setState("Telangana");
        p.setAddress(locality + ", Hyderabad");
        p.setPrice(new BigDecimal(price));
        p.setArea(new BigDecimal(area));
        p.setAreaUnit(unit);
        p.setFeatured(featured);
        p.setStatus(ListingStatus.PUBLISHED);
        p.setAvailability(Availability.AVAILABLE);
        p.setPriceNegotiable(d == Division.SALES);
        return p;
    }

    private static void rooms(Property p, int bed, int bath, int balconies) {
        p.setBedrooms(bed);
        p.setBathrooms(bath);
        p.setBalconies(balconies);
    }

    private static void approvals(Property p, String authority, String type, String number, String rera) {
        p.setApprovalAuthority(authority);
        p.setApprovalType(type);
        p.setApprovalNumber(number);
        p.setReraNumber(rera);
        if (p.getDocumentationDetails() == null) {
            p.setDocumentationDetails("Title verified by Prabha legal team. Sale deed, link documents and EC available on request.");
        }
    }

    private static void images(Property p, String... urls) {
        for (int i = 0; i < urls.length; i++) {
            PropertyImage img = new PropertyImage();
            img.setProperty(p);
            img.setUrl(urls[i]);
            img.setSortOrder(i);
            img.setCover(i == 0);
            p.getImages().add(img);
        }
    }

    private static java.util.LinkedHashSet<String> set(String... s) {
        return new java.util.LinkedHashSet<>(List.of(s));
    }

    private static java.util.ArrayList<String> list(String... s) {
        return new java.util.ArrayList<>(List.of(s));
    }
}
