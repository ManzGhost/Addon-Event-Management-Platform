package com.eventhub;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.qrcode.QRCodeWriter;
import jakarta.servlet.http.HttpServletRequest;
import org.bson.types.ObjectId;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import java.util.TreeMap;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
public class EventHubController {
    private final MongoTemplate mongo;
    private final PasswordEncoder encoder;
    private final TokenService tokens;
    private final EventEmailService emailService;
    private final CloudinaryStorageService cloudinaryStorage;

    @Value("${app.admin.email:}")
    private String envAdminEmail;

    @Value("${app.admin.password:}")
    private String envAdminPassword;

    public EventHubController(
            MongoTemplate mongo,
            PasswordEncoder encoder,
            TokenService tokens,
            EventEmailService emailService,
            CloudinaryStorageService cloudinaryStorage
    ) {
        this.mongo = mongo;
        this.encoder = encoder;
        this.tokens = tokens;
        this.emailService = emailService;
        this.cloudinaryStorage = cloudinaryStorage;
    }

    private String now() {
        return Instant.now().toString();
    }

    private String oid() {
        return UUID.randomUUID().toString().replace("-", "").substring(0, 24);
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> m(Object o) {
        return o instanceof Map<?, ?> x ? (Map<String, Object>) x : new LinkedHashMap<>();
    }

    private String str(Object o) {
        return o == null ? "" : String.valueOf(o);
    }

    private int num(Object o, int d) {
        try {
            return (int) Math.floor(Double.parseDouble(str(o)));
        } catch (Exception e) {
            return d;
        }
    }

    private boolean bool(Object o) {
        return Boolean.TRUE.equals(o);
    }

    private Map<String, Object> doc(String collection, String id) {
        if (id == null || id.isBlank()) {
            return null;
        }
        String cleanId = id.trim();
        Map<String, Object> found = m(mongo.findById(cleanId, Map.class, collection));
        if (!found.isEmpty()) {
            return found;
        }
        found = m(mongo.findOne(Query.query(Criteria.where("_id").is(cleanId)), Map.class, collection));
        if (!found.isEmpty()) {
            return found;
        }
        if (ObjectId.isValid(cleanId)) {
            found = m(mongo.findOne(
                    Query.query(Criteria.where("_id").is(new ObjectId(cleanId))),
                    Map.class,
                    collection
            ));
            if (!found.isEmpty()) {
                return found;
            }
        }
        return null;
    }

    private List> all(String collection, Query q) {
        List raw = mongo.find(q, Map.class, collection);
        List> list = new ArrayList<>();
        for (Map item : raw) {
            list.add(m(item));
        }
        return list;
    }

    private void save(String collection, Map<String, Object> d) {
        mongo.save(d, collection);
    }

    private Map<String, Object> response(String k, Object v) {
        Map<String, Object> x = new LinkedHashMap<>();
        x.put(k, v);
        return x;
    }

    private ResponseEntity> error(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(response("error", message));
    }

    private String slug(String v) {
        return str(v)
                .toLowerCase(Locale.ROOT)
                .trim()
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "");
    }

    private boolean validEmail(String e) {
        return e != null && Pattern.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$", e);
    }

    private String bearer(HttpServletRequest req) {
        String h = req.getHeader("Authorization");
        return h != null && h.startsWith("Bearer ") ? h.substring(7).trim() : null;
    }

    private Map<String, Object> principal(HttpServletRequest req, String role) {
        String t = bearer(req);
        if (t == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        Map<String, Object> p = m(tokens.verify(t));
        if (p.isEmpty() || !role.equals(p.get("role"))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied.");
        }
        if ("ORGANIZATION".equals(role)) {
            String id = str(p.get("organizationId"));
            Map<String, Object> org = doc("organizations", id);
            if (org == null) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Organization account not found.");
            }
            if (!"ACTIVE".equals(org.get("status"))) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Organization account is inactive.");
            }
        }
        return p;
    }

    private String orgId(HttpServletRequest r) {
        return str(principal(r, "ORGANIZATION").get("organizationId"));
    }

    private void requireOrg(HttpServletRequest r, String id) {
        if (!Objects.equals(orgId(r), id)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied.");
        }
    }

    private Map<String, Object> ownedEvent(HttpServletRequest r, String id) {
        Map<String, Object> e = doc("events", id);
        if (e == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found.");
        }
        requireOrg(r, str(e.get("organizationId")));
        return e;
    }

    private List> listBy(String c, String field, Object value) {
        return all(c, Query.query(Criteria.where(field).is(value)));
    }

    private List> eventsFor(String org) {
        return listBy("events", "organizationId", org);
    }

    private List> ticketsFor(String event) {
        return listBy("ticketCategories", "eventId", event);
    }

    private List> regsForEvent(String event) {
        return listBy("registrations", "eventId", event);
    }

    private List> regsForOrg(String org) {
        return listBy("registrations", "organizationId", org);
    }

    private List> formsFor(String event) {
        return listBy("registrationForms", "eventId", event);
    }

    private Map<String, Object> orgPublic(Map<String, Object> o) {
        Map<String, Object> x = new LinkedHashMap<>(o);
        x.remove("passwordHash");
        return x;
    }

    private Map<String, Object> availability(
            Map<String, Object> e,
            List> tickets,
            long registered
    ) {
        int max = num(e.get("maximumCapacity"), 0);
        int ticketTotal = tickets.stream().mapToInt(t -> num(t.get("totalQuantity"), 0)).sum();
        int effective = max > 0 ? Math.min(max, ticketTotal > 0 ? ticketTotal : max) : ticketTotal;
        List> enriched = new ArrayList<>();
        boolean any = false;
        for (Map<String, Object> t : tickets) {
            Map<String, Object> x = new LinkedHashMap<>(t);
            int rem = Math.max(0, num(t.get("totalQuantity"), 0) - num(t.get("registeredQuantity"), 0));
            x.put("remainingQuantity", rem);
            if (rem > 0) {
                any = true;
            }
            enriched.add(x);
        }
        int remaining = Math.max(0, effective - (int) registered);
        String reason = null;
        String today = LocalDate.now().toString();
        if (!bool(e.get("published")) || bool(e.get("takenDownByAdmin"))) {
            reason = "This event is not currently published.";
        } else if ("CANCELLED".equals(e.get("registrationStatus"))) {
            reason = "This event has been cancelled by the organizer.";
        } else if ("CLOSED".equals(e.get("registrationStatus"))) {
            reason = "Registrations are closed for this event.";
        } else if (!str(e.get("registrationStartDate")).isBlank()
                && today.compareTo(str(e.get("registrationStartDate")).substring(0, Math.min(10, str(e.get("registrationStartDate")).length()))) < 0) {
            reason = "Registration has not opened yet.";
        } else if (!str(e.get("registrationEndDate")).isBlank()
                && today.compareTo(str(e.get("registrationEndDate")).substring(0, Math.min(10, str(e.get("registrationEndDate")).length()))) > 0) {
            reason = "The registration deadline has passed.";
        } else if (remaining <= 0 || !any) {
            reason = "All seats for this event are currently full.";
        }
        Map<String, Object> a = new LinkedHashMap<>();
        a.put("canRegister", reason == null);
        if (reason != null) {
            a.put("reason", reason);
        }
        a.put("totalRegistered", registered);
        a.put("maximumCapacity", effective);
        a.put("remainingSeats", remaining);
        a.put("tickets", enriched);
        return a;
    }

    private List> defaultFields() {
        List> f = new ArrayList<>();
        f.add(field("f-name", "fullName", "Full Name", "short_text", true, 0));
        f.add(field("f-email", "email", "Email Address", "email", true, 1));
        f.add(field("f-phone", "phone", "Phone Number", "phone", true, 2));
        f.add(field("f-org", "collegeOrCompany", "College / University or Company", "short_text", false, 3));
        Map<String, Object> role = field("f-role", "designation", "Role / Year of Study", "dropdown", false, 4);
        role.put("options", List.of("Student", "Software Engineer", "Product / Design", "Founder / Lead", "Researcher", "Other"));
        f.add(role);
        return f;
    }

    private Map<String, Object> field(String id, String key, String label, String type, boolean required, int order) {
        Map<String, Object> x = new LinkedHashMap<>();
        x.put("id", id);
        x.put("key", key);
        x.put("label", label);
        x.put("type", type);
        x.put("required", required);
        x.put("order", order);
        return x;
    }

    private Map<String, Object> defaultTheme(String name, String description) {
        return new LinkedHashMap<>(Map.of(
                "template", "modern-summit",
                "primaryColor", "#4f46e5",
                "backgroundColor", "#ffffff",
                "surfaceColor", "#f8fafc",
                "textColor", "#0f172a",
                "fontFamily", "Plus Jakarta Sans",
                "heroStyle", "split",
                "heroHeading", name,
                "heroSubheading", description,
                "ctaLabel", "Reserve Your Pass"
        ));
    }

    private List> defaultSections(Map<String, Object> e) {
        List> a = new ArrayList<>();
        String[] types = {"about", "highlights", "schedule", "speakers", "sponsors", "venue", "faq", "contact"};
        String[] titles = {
                "About the Event",
                "Key Highlights",
                "Event Schedule",
                "Speakers & Guests",
                "Sponsors & Partners",
                "Venue Details",
                "Frequently Asked Questions",
                "Contact Information"
        };
        for (int i = 0; i < types.length; i++) {
            Map<String, Object> x = new LinkedHashMap<>();
            x.put("id", "sec-" + types[i]);
            x.put("type", types[i]);
            x.put("title", titles[i]);
            x.put("subtitle", "");
            x.put("visible", true);
            x.put("order", i);
            if (i == 0) {
                x.put("body", e.get("description"));
            }
            if (i == 5) {
                x.put("venueDetails", Map.of("name", str(e.get("venue")), "address", str(e.get("venue"))));
            }
            if (i == 7) {
                x.put("contactDetails", e.get("contactInformation"));
            }
            a.add(x);
        }
        return a;
    }

    private void ensureForm(String eventId) {
        if (formsFor(eventId).isEmpty()) {
            Map<String, Object> f = new LinkedHashMap<>();
            f.put("_id", oid());
            f.put("eventId", eventId);
            f.put("fields", defaultFields());
            f.put("createdAt", now());
            f.put("updatedAt", now());
            save("registrationForms", f);
        }
    }

    private void ensureDefaultTickets(String eventId, int cap) {
        if (!ticketsFor(eventId).isEmpty()) {
            return;
        }
        int general = Math.max(1, (int) Math.round(cap * 0.6));
        int student = Math.max(1, (int) Math.round(cap * 0.3));
        int vip = Math.max(1, cap - general - student);
        for (Object[] a : new Object[][]{{"General Pass", general}, {"Student Pass", student}, {"VIP Pass", vip}}) {
            Map<String, Object> t = new LinkedHashMap<>();
            t.put("_id", oid());
            t.put("eventId", eventId);
            t.put("categoryName", a[0]);
            t.put("description", "Free event ticket.");
            t.put("totalQuantity", a[1]);
            t.put("registeredQuantity", 0);
            save("ticketCategories", t);
        }
    }

    private Map<String, Object> createEventDoc(Map<String, Object> b, String organizationId, Map<String, Object> org) {
        String name = str(b.get("eventName")).trim();
        String description = str(b.get("description")).trim();
        String eventDate = str(b.get("eventDate"));
        String raw = slug(str(b.getOrDefault("slug", name)));
        if (raw.isBlank()) {
            raw = "event-" + System.currentTimeMillis();
        }
        String unique = raw;
        if (!mongo.find(Query.query(Criteria.where("slug").is(unique)), Map.class, "events").isEmpty()) {
            unique = raw + "-" + new Random().nextInt(9000);
        }
        int cap = Math.max(1, num(b.get("maximumCapacity"), 100));
        String timestamp = now();
        Map<String, Object> contact = m(b.get("contactInformation"));
        Map<String, Object> e = new LinkedHashMap<>();
        e.put("_id", oid());
        e.put("organizationId", organizationId);
        e.put("eventName", name);
        e.put("slug", unique);
        e.put("description", description);
        e.put("category", str(b.getOrDefault("category", "Technology")));
        e.put("eventDate", eventDate);
        e.put("startTime", str(b.getOrDefault("startTime", "09:00")));
        e.put("endTime", str(b.getOrDefault("endTime", "17:00")));
        e.put("venue", str(b.getOrDefault("venue", "Online")));
        String mode = str(b.getOrDefault("eventMode", "OFFLINE"));
        if (!List.of("ONLINE", "OFFLINE", "HYBRID").contains(mode)) {
            mode = "OFFLINE";
        }
        e.put("eventMode", mode);
        e.put("organizerDetails", str(b.getOrDefault("organizerDetails", org.get("organizationName"))));
        e.put("contactInformation", contact.isEmpty() ? Map.of("email", str(org.get("email")), "phone", str(org.get("phone"))) : contact);
        e.put("banner", str(b.getOrDefault("banner", "/src/assets/images/hero_tech_conference_1796797891783.jpg")));
        e.put("logo", str(b.getOrDefault("logo", org.get("logo"))));
        e.put("galleryImages", b.getOrDefault("galleryImages", List.of()));
        e.put("promoVideoUrl", str(b.getOrDefault("promoVideoUrl", "")));
        e.put("landingPageSections", defaultSections(e));
        e.put("themeConfiguration", defaultTheme(name, description));
        e.put("published", Boolean.TRUE.equals(b.get("published")));
        e.put("registrationStatus", "OPEN");
        e.put("registrationStartDate", str(b.getOrDefault("registrationStartDate", LocalDate.now().toString())));
        e.put("registrationEndDate", str(b.getOrDefault("registrationEndDate", eventDate)));
        e.put("maximumCapacity", cap);
        e.put("reservedCount", 0);
        e.put("createdAt", timestamp);
        e.put("updatedAt", timestamp);
        return e;
    }

    private Map<String, Object> enrichEvent(Map<String, Object> e) {
        Map<String, Object> x = new LinkedHashMap<>(e);
        long n = regsForEvent(str(e.get("_id"))).stream().filter(r -> "CONFIRMED".equals(m(r).get("status"))).count();
        x.put("totalRegistrations", n);
        x.put("remainingSeats", Math.max(0, num(e.get("maximumCapacity"), 0) - (int) n));
        return x;
    }

    private String csvCell(Object v) {
        String x = v == null ? "" : (v instanceof List<?> l ? l.stream().map(Object::toString).collect(Collectors.joining("; ")) : String.valueOf(v));
        x = x.replace("\r", " ").replace("\n", " ").trim();
        if (x.matches("^[=+\\-@\\t].*")) {
            x = "'" + x;
        }
        if (x.contains(",") || x.contains("\"")) {
            x = "\"" + x.replace("\"", "\"\"") + "\"";
        }
        return x;
    }

    private String qrDataUrl(String value) {
        try {
            var matrix = new QRCodeWriter().encode(value, BarcodeFormat.QR_CODE, 220, 220);
            var out = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(matrix, "PNG", out);
            return "data:image/png;base64," + Base64.getEncoder().encodeToString(out.toByteArray());
        } catch (Exception ex) {
            return "";
        }
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of("status", "ok", "service", "EventHub Spring Boot API");
    }

    @PostMapping("/auth/signup")
    public ResponseEntity<?> signup(@RequestBody Map<String, Object> b) {
        String name = str(b.get("organizationName")).trim();
        String email = str(b.get("email")).trim().toLowerCase();
        String password = str(b.get("password"));
        if (name.length() < 2 || !validEmail(email) || password.length() < 8) {
            return error(HttpStatus.BAD_REQUEST, "Organization name, valid email, and password (8+ characters) are required.");
        }
        if (!mongo.find(Query.query(Criteria.where("email").is(email)), Map.class, "organizations").isEmpty()) {
            return error(HttpStatus.CONFLICT, "An organization with this email already exists.");
        }
        Map<String, Object> o = new LinkedHashMap<>();
        o.put("_id", oid());
        o.put("organizationName", name);
        o.put("email", email);
        o.put("phone", str(b.get("phone")));
        o.put("logo", str(b.get("logo")));
        o.put("description", str(b.get("description")));
        o.put("status", "ACTIVE");
        o.put("passwordHash", encoder.encode(password));
        o.put("createdAt", now());
        o.put("updatedAt", now());
        save("organizations", o);
        String token = tokens.create(str(o.get("_id")), "ORGANIZATION", email, str(o.get("_id")));
        return ResponseEntity.status(201).body(Map.of("token", token, "organization", orgPublic(o)));
    }

    @PostMapping("/auth/login")
    public ResponseEntity<?> login(@RequestBody Map<String, Object> b) {
        String email = str(b.get("email")).trim().toLowerCase();
        Map<String, Object> o = m(mongo.findOne(Query.query(Criteria.where("email").is(email)), Map.class, "organizations"));
        if (o.isEmpty() || !"ACTIVE".equals(o.get("status")) || !encoder.matches(str(b.get("password")), str(o.get("passwordHash")))) {
            return error(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }
        return ResponseEntity.ok(Map.of(
                "token", tokens.create(str(o.get("_id")), "ORGANIZATION", email, str(o.get("_id"))),
                "organization", orgPublic(o)
        ));
    }

    @GetMapping("/organizations/profile")
    public Map<String, Object> profile(HttpServletRequest r) {
        return response("organization", orgPublic(doc("organizations", orgId(r))));
    }

    @PutMapping("/organizations/profile")
    public ResponseEntity<?> updateProfile(HttpServletRequest r, @RequestBody Map<String, Object> b) {
        String id = orgId(r);
        Map<String, Object> o = doc("organizations", id);
        for (String k : List.of("organizationName", "phone", "logo", "description")) {
            if (b.containsKey(k)) {
                o.put(k, b.get(k));
            }
        }
        o.put("updatedAt", now());
        save("organizations", o);
        return ResponseEntity.ok(response("organization", orgPublic(o)));
    }

    @PutMapping("/organizations/password")
    public ResponseEntity<?> changePassword(HttpServletRequest r, @RequestBody Map<String, Object> b) {
        String id = orgId(r);
        Map<String, Object> o = doc("organizations", id);
        if (!encoder.matches(str(b.get("currentPassword")), str(o.get("passwordHash")))) {
            return error(HttpStatus.BAD_REQUEST, "Current password is incorrect.");
        }
        String p = str(b.get("newPassword"));
        if (p.length() < 8) {
            return error(HttpStatus.BAD_REQUEST, "New password must contain at least 8 characters.");
        }
        o.put("passwordHash", encoder.encode(p));
        o.put("updatedAt", now());
        save("organizations", o);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }

    @DeleteMapping("/organizations/account")
    public ResponseEntity<?> deleteAccount(HttpServletRequest r, @RequestBody Map<String, Object> b) {
        String id = orgId(r);
        Map<String, Object> o = doc("organizations", id);
        if (!encoder.matches(str(b.get("password")), str(o.get("passwordHash")))) {
            return error(HttpStatus.BAD_REQUEST, "Password is incorrect.");
        }
        List> ev = eventsFor(id);
        List<String> ids = ev.stream().map(x -> str(x.get("_id"))).toList();
        mongo.remove(Query.query(Criteria.where("_id").is(id)), "organizations");
        mongo.remove(Query.query(Criteria.where("organizationId").is(id)), "events");
        mongo.remove(Query.query(Criteria.where("organizationId").is(id)), "registrations");
        if (!ids.isEmpty()) {
            mongo.remove(Query.query(Criteria.where("eventId").in(ids)), "registrationForms");
            mongo.remove(Query.query(Criteria.where("eventId").in(ids)), "ticketCategories");
            mongo.remove(Query.query(Criteria.where("eventId").in(ids)), "registrations");
        }
        return ResponseEntity.ok(Map.of("deleted", true, "message", "Organization account and associated data deleted."));
    }

    @GetMapping("/dashboard/stats")
    public Map<String, Object> dashboard(HttpServletRequest r) {
        String id = orgId(r);
        List> ev = eventsFor(id);
        List> regs = regsForOrg(id);
        List> confirmedRegs = regs.stream().filter(q -> "CONFIRMED".equals(q.get("status"))).toList();
        long total = confirmedRegs.size();
        String today = LocalDate.now().toString();
        List> upcoming = ev.stream().filter(e -> str(e.get("eventDate")).compareTo(today) >= 0).toList();
        List> past = ev.stream().filter(e -> str(e.get("eventDate")).compareTo(today) < 0).toList();
        Map<String, Object> x = new LinkedHashMap<>();
        x.put("totalEvents", ev.size());
        x.put("activeEvents", ev.stream().filter(e -> bool(e.get("published")) && "OPEN".equals(e.get("registrationStatus"))).count());
        x.put("totalRegistrations", total);
        x.put("upcomingEventsCount", upcoming.size());
        x.put("pastEventsCount", past.size());
        x.put("upcomingEvents", upcoming.stream().map(this::enrichEvent).limit(5).toList());
        x.put("pastEvents", past.stream().map(this::enrichEvent).limit(5).toList());
        x.put("recentRegistrations", confirmedRegs.stream()
                .sorted(Comparator.comparing((Map<String, Object> a) -> str(a.get("registrationDate"))).reversed())
                .limit(8)
                .toList());
        x.put("registrationsByDate", registrationTrend(confirmedRegs));
        x.put("registrationsByEvent", ev.stream().map(e -> Map.<String, Object>of(
                "eventName", str(e.get("eventName")),
                "registrations", confirmedRegs.stream().filter(q -> str(e.get("_id")).equals(str(q.get("eventId")))).count(),
                "capacity", num(e.get("maximumCapacity"), 0)
        )).toList());
        return x;
    }

    @GetMapping("/events")
    public Map<String, Object> getEvents(HttpServletRequest r) {
        return response("events", eventsFor(orgId(r)).stream().map(this::enrichEvent).toList());
    }

    @PostMapping("/events")
    public ResponseEntity<?> createEvent(HttpServletRequest r, @RequestBody Map<String, Object> b) {
        String id = orgId(r);
        if (str(b.get("eventName")).trim().length() < 3
                || str(b.get("description")).trim().length() < 10
                || !str(b.get("eventDate")).matches("\\d{4}-\\d{2}-\\d{2}")) {
            return error(HttpStatus.BAD_REQUEST, "Event name, description, and valid event date are required.");
        }
        Map<String, Object> o = doc("organizations", id);
        Map<String, Object> e = createEventDoc(b, id, o);
        save("events", e);
        ensureForm(str(e.get("_id")));
        if (b.get("initialTickets") instanceof List<?> initial && !initial.isEmpty()) {
            for (Object item : initial) {
                Map<String, Object> it = m(item);
                Map<String, Object> t = new LinkedHashMap<>();
                t.put("_id", oid());
                t.put("eventId", str(e.get("_id")));
                t.put("categoryName", str(it.getOrDefault("categoryName", "General Pass")));
                t.put("description", str(it.getOrDefault("description", "")));
                t.put("totalQuantity", Math.max(1, num(it.get("totalQuantity"), 1)));
                t.put("registeredQuantity", 0);
                save("ticketCategories", t);
            }
        } else {
            ensureDefaultTickets(str(e.get("_id")), num(e.get("maximumCapacity"), 100));
        }
        return ResponseEntity.status(201).body(response("event", enrichEvent(e)));
    }

    @GetMapping("/events/{id}")
    public Map<String, Object> getEvent(HttpServletRequest r, @PathVariable String id) {
        Map<String, Object> e = ownedEvent(r, id);
        return Map.of(
                "event", enrichEvent(e),
                "tickets", ticketsFor(id).stream().map(t -> {
                    Map<String, Object> x = new LinkedHashMap<>(t);
                    x.put("remainingQuantity", Math.max(0, num(t.get("totalQuantity"), 0) - num(t.get("registeredQuantity"), 0)));
                    return x;
                }).toList()
        );
    }

    @PutMapping("/events/{id}")
    public ResponseEntity<?> updateEvent(HttpServletRequest r, @PathVariable String id, @RequestBody Map<String, Object> b) {
        Map<String, Object> e = ownedEvent(r, id);
        for (String k : List.of(
                "eventName", "description", "category", "eventDate", "startTime", "endTime",
                "venue", "eventMode", "organizerDetails", "contactInformation", "banner", "logo",
                "galleryImages", "promoVideoUrl", "maximumCapacity", "registrationStartDate",
                "registrationEndDate", "slug"
        )) {
            if (b.containsKey(k)) {
                e.put(k, b.get(k));
            }
        }
        e.put("updatedAt", now());
        save("events", e);
        return ResponseEntity.ok(response("event", enrichEvent(e)));
    }

    @DeleteMapping("/events/{id}")
    public ResponseEntity<?> deleteEvent(HttpServletRequest r, @PathVariable String id) {
        ownedEvent(r, id);
        mongo.remove(Query.query(Criteria.where("_id").is(id)), "events");
        mongo.remove(Query.query(Criteria.where("eventId").is(id)), "registrationForms");
        mongo.remove(Query.query(Criteria.where("eventId").is(id)), "ticketCategories");
        mongo.remove(Query.query(Criteria.where("eventId").is(id)), "registrations");
        return ResponseEntity.ok(Map.of("message", "Event deleted."));
    }

    private ResponseEntity<?> lifecycle(HttpServletRequest r, String id, String status, Boolean pub) {
        Map<String, Object> e = ownedEvent(r, id);
        if (status != null) {
            e.put("registrationStatus", status);
        }
        if (pub != null) {
            e.put("published", pub);
        }
        e.put("updatedAt", now());
        save("events", e);
        return ResponseEntity.ok(response("event", e));
    }

    @PatchMapping("/events/{id}/publish")
    public ResponseEntity<?> publish(HttpServletRequest r, @PathVariable String id) {
        return lifecycle(r, id, null, true);
    }

    @PatchMapping("/events/{id}/unpublish")
    public ResponseEntity<?> unpublish(HttpServletRequest r, @PathVariable String id) {
        return lifecycle(r, id, null, false);
    }

    @PatchMapping("/events/{id}/close")
    public ResponseEntity<?> close(HttpServletRequest r, @PathVariable String id) {
        return lifecycle(r, id, "CLOSED", null);
    }

    @PatchMapping("/events/{id}/reopen")
    public ResponseEntity<?> reopen(HttpServletRequest r, @PathVariable String id) {
        return lifecycle(r, id, "OPEN", null);
    }

    @PatchMapping("/events/{id}/cancel")
    public ResponseEntity<?> cancel(HttpServletRequest r, @PathVariable String id) {
        return lifecycle(r, id, "CANCELLED", null);
    }

    @GetMapping("/events/{id}/landing-page")
    public Map<String, Object> getLanding(HttpServletRequest r, @PathVariable String id) {
        Map<String, Object> e = ownedEvent(r, id);
        Map<String, Object> x = new LinkedHashMap<>();
        x.put("eventId", id);
        for (String k : List.of("slug", "banner", "logo", "galleryImages", "landingPageSections", "themeConfiguration")) {
            x.put(k, e.get(k));
        }
        return x;
    }

    @PutMapping("/events/{id}/landing-page")
    public ResponseEntity<?> putLanding(HttpServletRequest r, @PathVariable String id, @RequestBody Map<String, Object> b) {
        Map<String, Object> e = ownedEvent(r, id);
        if (!(b.get("landingPageSections") instanceof List<?>)) {
            return error(HttpStatus.BAD_REQUEST, "landingPageSections must be an array.");
        }
        for (String k : List.of("landingPageSections", "themeConfiguration", "banner", "logo", "galleryImages")) {
            if (b.containsKey(k)) {
                e.put(k, b.get(k));
            }
        }
        e.put("updatedAt", now());
        save("events", e);
        return ResponseEntity.ok(getLanding(r, id));
    }

    @GetMapping("/events/{id}/registration-form")
    public Map<String, Object> getForm(HttpServletRequest r, @PathVariable String id) {
        ownedEvent(r, id);
        ensureForm(id);
        return response("form", formsFor(id).get(0));
    }

    @PutMapping("/events/{id}/registration-form")
    public ResponseEntity<?> putForm(HttpServletRequest r, @PathVariable String id, @RequestBody Map<String, Object> b) {
        ownedEvent(r, id);
        if (!(b.get("fields") instanceof List<?> fields) || fields.isEmpty()) {
            return error(HttpStatus.BAD_REQUEST, "Registration form must contain at least one field.");
        }
        ensureForm(id);
        Map<String, Object> f = formsFor(id).get(0);
        f.put("fields", fields);
        f.put("updatedAt", now());
        save("registrationForms", f);
        return ResponseEntity.ok(response("form", f));
    }

    @GetMapping("/events/{id}/tickets")
    public Map<String, Object> getTickets(HttpServletRequest r, @PathVariable String id) {
        ownedEvent(r, id);
        return response("tickets", ticketsFor(id).stream().map(t -> {
            Map<String, Object> x = new LinkedHashMap<>(t);
            x.put("remainingQuantity", Math.max(0, num(t.get("totalQuantity"), 0) - num(t.get("registeredQuantity"), 0)));
            return x;
        }).toList());
    }

    @PostMapping("/events/{id}/tickets")
    public ResponseEntity<?> addTicket(HttpServletRequest r, @PathVariable String id, @RequestBody Map<String, Object> b) {
        ownedEvent(r, id);
        if (str(b.get("categoryName")).trim().length() < 2 || num(b.get("totalQuantity"), 0) < 1) {
            return error(HttpStatus.BAD_REQUEST, "Ticket category name and quantity are required.");
        }
        Map<String, Object> t = new LinkedHashMap<>();
        t.put("_id", oid());
        t.put("eventId", id);
        t.put("categoryName", str(b.get("categoryName")).trim());
        t.put("description", str(b.get("description")));
        t.put("totalQuantity", num(b.get("totalQuantity"), 1));
        t.put("registeredQuantity", 0);
        save("ticketCategories", t);
        t.put("remainingQuantity", t.get("totalQuantity"));
        return ResponseEntity.status(201).body(response("ticket", t));
    }

    @PutMapping("/tickets/{ticketId}")
    public ResponseEntity<?> updateTicket(HttpServletRequest r, @PathVariable String ticketId, @RequestBody Map<String, Object> b) {
        Map<String, Object> t = doc("ticketCategories", ticketId);
        if (t == null) {
            return error(HttpStatus.NOT_FOUND, "Ticket category not found.");
        }
        ownedEvent(r, str(t.get("eventId")));
        for (String k : List.of("categoryName", "description", "totalQuantity")) {
            if (b.containsKey(k)) {
                t.put(k, b.get(k));
            }
        }
        if (num(t.get("totalQuantity"), 0) < num(t.get("registeredQuantity"), 0)) {
            return error(HttpStatus.BAD_REQUEST, "Quantity cannot be lower than registered seats.");
        }
        save("ticketCategories", t);
        return ResponseEntity.ok(response("ticket", t));
    }

    @DeleteMapping("/tickets/{ticketId}")
    public ResponseEntity<?> deleteTicket(HttpServletRequest r, @PathVariable String ticketId) {
        Map<String, Object> t = doc("ticketCategories", ticketId);
        if (t == null) {
            return error(HttpStatus.NOT_FOUND, "Ticket category not found.");
        }
        ownedEvent(r, str(t.get("eventId")));
        mongo.remove(Query.query(Criteria.where("_id").is(ticketId)), "ticketCategories");
        return ResponseEntity.ok(Map.of("message", "Ticket category deleted."));
    }

    private List> registrationTrend(List> registrations) {
        Map<String, Long> counts = new TreeMap<>();
        for (Map<String, Object> r : registrations) {
            String d = str(r.get("registrationDate"));
            if (d.length() >= 10) {
                String day = d.substring(0, 10);
                counts.put(day, counts.getOrDefault(day, 0L) + 1);
            }
        }
        return counts.entrySet().stream()
                .map(e -> Map.<String, Object>of("date", e.getKey(), "count", e.getValue()))
                .toList();
    }

    @GetMapping("/events/{id}/stats")
    public Map<String, Object> eventStats(HttpServletRequest r, @PathVariable String id) {
        Map<String, Object> e = ownedEvent(r, id);
        List> ts = ticketsFor(id);
        List> rs = regsForEvent(id);
        List> confirmed = rs.stream().filter(x -> "CONFIRMED".equals(x.get("status"))).toList();
        long count = confirmed.size();
        Map<String, Object> a = availability(e, ts, count);
        List> by = ts.stream().map(t -> Map.<String, Object>of(
                "ticketCategoryId", str(t.get("_id")),
                "categoryName", str(t.get("categoryName")),
                "totalQuantity", num(t.get("totalQuantity"), 0),
                "registeredQuantity", num(t.get("registeredQuantity"), 0),
                "remainingQuantity", Math.max(0, num(t.get("totalQuantity"), 0) - num(t.get("registeredQuantity"), 0))
        )).toList();
        return Map.of(
                "totalRegistrations", count,
                "maximumCapacity", a.get("maximumCapacity"),
                "remainingSeats", a.get("remainingSeats"),
                "registrationsByTicket", by,
                "registrationsOverTime", registrationTrend(confirmed)
        );
    }

    @GetMapping("/events/{id}/participants")
    public Map<String, Object> eventParticipants(HttpServletRequest r, @PathVariable String id, @RequestParam Map<String, String> q) {
        ownedEvent(r, id);
        return participantPage(regsForEvent(id), q);
    }

    @GetMapping("/participants")
    public Map<String, Object> participants(HttpServletRequest r, @RequestParam Map<String, String> q) {
        String org = orgId(r);
        return participantPage(regsForOrg(org), q);
    }

    private Map<String, Object> participantPage(List> list, Map<String, String> q) {
        String search = q.getOrDefault("search", "").toLowerCase();
        String category = q.getOrDefault("ticketCategoryId", q.getOrDefault("category", ""));
        String eventId = q.getOrDefault("eventId", "");

        int page = Math.max(1, num(q.get("page"), 1));
        int limit = Math.min(100, Math.max(5, num(q.get("limit"), 20)));

        List> f = list.stream()
                .filter(x -> eventId.isBlank() || eventId.equals(str(x.get("eventId"))))
                .filter(x -> category.isBlank() || category.equals(str(x.get("ticketCategoryId"))))
                .filter(x -> q.getOrDefault("dateFrom", "").isBlank()
                        || str(x.get("registrationDate")).compareTo(q.get("dateFrom")) >= 0)
                .filter(x -> q.getOrDefault("dateTo", "").isBlank()
                        || str(x.get("registrationDate"))
                        .substring(0, Math.min(10, str(x.get("registrationDate")).length()))
                        .compareTo(q.get("dateTo")) <= 0)
                .filter(x -> search.isBlank()
                        || str(x.get("participantName")).toLowerCase().contains(search)
                        || str(x.get("participantEmail")).toLowerCase().contains(search)
                        || str(x.get("participantPhone")).toLowerCase().contains(search)
                        || str(x.get("registrationId")).toLowerCase().contains(search))
                .sorted(Comparator.comparing((Map<String, Object> x) -> str(x.get("registrationDate"))).reversed())
                .toList();

        int from = Math.min(f.size(), (page - 1) * limit);
        int to = Math.min(f.size(), from + limit);

        return Map.of(
                "participants", f.subList(from, to),
                "total", f.size(),
                "page", page,
                "totalPages", Math.max(1, (int) Math.ceil(f.size() / (double) limit))
        );
    }

    @GetMapping("/participants/{id}")
    public ResponseEntity<?> participant(HttpServletRequest r, @PathVariable String id) {
        String org = orgId(r);
        Map<String, Object> x = doc("registrations", id);
        if (x == null || !org.equals(str(x.get("organizationId")))) {
            return error(HttpStatus.NOT_FOUND, "Participant not found.");
        }
        return ResponseEntity.ok(response("participant", x));
    }

    @GetMapping("/events/{id}/participants/export")
    public ResponseEntity<byte[]> export(HttpServletRequest r, @PathVariable String id) {
        ownedEvent(r, id);
        List> rs = regsForEvent(id);
        StringBuilder b = new StringBuilder("Registration ID,Name,Email,Phone,Ticket Category,Registration Date,Status\n");
        for (Map<String, Object> x : rs) {
            b.append(csvCell(x.get("registrationId"))).append(',')
                    .append(csvCell(x.get("participantName"))).append(',')
                    .append(csvCell(x.get("participantEmail"))).append(',')
                    .append(csvCell(x.get("participantPhone"))).append(',')
                    .append(csvCell(x.get("ticketCategoryName"))).append(',')
                    .append(csvCell(x.get("registrationDate"))).append(',')
                    .append(csvCell(x.get("status"))).append("\n");
        }
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=event-participants.csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(b.toString().getBytes(StandardCharsets.UTF_8));
    }

    @GetMapping("/public/events")
    public Map<String, Object> publicEvents(
            @RequestParam(defaultValue = "") String search,
            @RequestParam(defaultValue = "ALL") String mode
    ) {
        List> allEvents = all(
                "events",
                Query.query(Criteria.where("published").is(true).and("takenDownByAdmin").ne(true))
        );
        List> ev = new ArrayList<>();
        for (Map<String, Object> e : allEvents) {
            Map<String, Object> o = doc("organizations", str(e.get("organizationId")));
            if (o == null || !"ACTIVE".equals(o.get("status"))) {
                continue;
            }
            long n = regsForEvent(str(e.get("_id"))).stream().filter(x -> "CONFIRMED".equals(m(x).get("status"))).count();
            Map<String, Object> a = availability(e, ticketsFor(str(e.get("_id"))), n);
            Map<String, Object> x = new LinkedHashMap<>();
            for (String k : List.of(
                    "_id", "eventName", "slug", "description", "category", "eventDate",
                    "startTime", "endTime", "venue", "eventMode", "banner", "logo", "registrationStatus"
            )) {
                x.put(k, e.get(k));
            }
            x.put("organizationName", o.get("organizationName"));
            x.put("remainingSeats", a.get("remainingSeats"));
            x.put("maximumCapacity", a.get("maximumCapacity"));
            x.put("canRegister", a.get("canRegister"));
            ev.add(x);
        }
        String s = search.toLowerCase();
        List> filtered = ev.stream()
                .filter(e -> s.isBlank() || e.values().stream().anyMatch(v -> str(v).toLowerCase().contains(s)))
                .toList();
        Map<String, Object> counts = new LinkedHashMap<>();
        counts.put("ALL", filtered.size());
        for (String md : List.of("OFFLINE", "HYBRID", "ONLINE")) {
            counts.put(md, filtered.stream().filter(e -> md.equals(e.get("eventMode"))).count());
        }
        String m = mode.toUpperCase();
        if (!List.of("ALL", "OFFLINE", "HYBRID", "ONLINE").contains(m)) {
            m = "ALL";
        }
        String selected = m;
        return Map.of(
                "events", selected.equals("ALL") ? filtered : filtered.stream().filter(e -> selected.equals(e.get("eventMode"))).toList(),
                "modeCounts", counts
        );
    }

    @GetMapping("/public/events/{slug}")
    public ResponseEntity<?> publicEvent(@PathVariable String slug) {
        Map<String, Object> e = m(mongo.findOne(Query.query(Criteria.where("slug").is(slug)), Map.class, "events"));
        if (e.isEmpty() || !bool(e.get("published")) || bool(e.get("takenDownByAdmin"))) {
            return error(HttpStatus.NOT_FOUND, "This event page is not available or has not been published yet.");
        }
        Map<String, Object> o = doc("organizations", str(e.get("organizationId")));
        if (o == null || !"ACTIVE".equals(o.get("status"))) {
            return error(HttpStatus.NOT_FOUND, "This event is currently unavailable.");
        }
        List> r = regsForEvent(str(e.get("_id")));
        long n = r.stream().filter(x -> "CONFIRMED".equals(x.get("status"))).count();
        ensureForm(str(e.get("_id")));
        Map<String, Object> form = formsFor(str(e.get("_id"))).get(0);
        return ResponseEntity.ok(Map.of(
                "event", e,
                "organization", Map.of(
                        "organizationName", o.get("organizationName"),
                        "logo", o.get("logo"),
                        "description", o.get("description")
                ),
                "registrationForm", form,
                "availability", availability(e, ticketsFor(str(e.get("_id"))), n)
        ));
    }

    @GetMapping("/public/events/{slug}/availability")
    public ResponseEntity<?> publicAvailability(@PathVariable String slug) {
        Map<String, Object> e = m(mongo.findOne(Query.query(Criteria.where("slug").is(slug)), Map.class, "events"));
        if (e.isEmpty()) {
            return error(HttpStatus.NOT_FOUND, "Event not found.");
        }
        long n = regsForEvent(str(e.get("_id"))).stream().filter(x -> "CONFIRMED".equals(x.get("status"))).count();
        return ResponseEntity.ok(availability(e, ticketsFor(str(e.get("_id"))), n));
    }

    @PostMapping("/public/events/{slug}/register")
    public ResponseEntity<?> register(@PathVariable String slug, @RequestBody Map<String, Object> b) {
        Map<String, Object> e = m(mongo.findOne(Query.query(Criteria.where("slug").is(slug)), Map.class, "events"));
        if (e.isEmpty() || !bool(e.get("published")) || bool(e.get("takenDownByAdmin"))) {
            return error(HttpStatus.NOT_FOUND, "This event is not open for public registration.");
        }
        Map<String, Object> o = doc("organizations", str(e.get("organizationId")));
        if (o == null || !"ACTIVE".equals(o.get("status"))) {
            return error(HttpStatus.NOT_FOUND, "Event organization is currently unavailable.");
        }
        String eid = str(e.get("_id"));
        String ticketId = str(b.get("ticketCategoryId"));
        long existingCount = regsForEvent(eid).stream().filter(x -> "CONFIRMED".equals(x.get("status"))).count();
        Map<String, Object> currentAvailability = availability(e, ticketsFor(eid), existingCount);
        if (!Boolean.TRUE.equals(currentAvailability.get("canRegister"))) {
            return error(HttpStatus.CONFLICT, str(currentAvailability.get("reason")));
        }
        ensureForm(eid);
        Map<String, Object> form = formsFor(eid).get(0);
        Map<String, Object> details = m(b.get("participantDetails"));
        List> fields = new ArrayList<>();
        if (form.get("fields") instanceof List<?> rawFields) {
            for (Object item : rawFields) {
                fields.add(m(item));
            }
        }
        Map<String, Object> clean = new LinkedHashMap<>();
        Map<String, Object> errors = new LinkedHashMap<>();

        for (Map<String, Object> f : fields) {
            String key = str(f.get("key"));
            String type = str(f.get("type"));
            String label = str(f.get("label"));
            Object val = details.get(key);
            boolean empty = val == null || str(val).isBlank() || (val instanceof List<?> l && l.isEmpty());
            if (bool(f.get("required")) && empty) {
                errors.put(key, label + " is required.");
                continue;
            }
            if (empty) {
                clean.put(key, type.equals("checkbox") ? List.of() : "");
                continue;
            }
            String v = str(val).trim();
            if (type.equals("email") && !validEmail(v)) {
                errors.put(key, "Please enter a valid email address for " + label + ".");
            } else if (type.equals("phone") && !v.matches("^[+]?[0-9\\s\\-().]{7,20}$")) {
                errors.put(key, "Please enter a valid phone number for " + label + ".");
            } else if (List.of("dropdown", "radio").contains(type) && f.get("options") instanceof List<?> opts && !opts.contains(v)) {
                errors.put(key, "Please choose a valid option for " + label + ".");
            } else if (type.equals("number")) {
                try {
                    double n = Double.parseDouble(v);
                    if ((f.get("min") != null && n < num(f.get("min"), 0)) || (f.get("max") != null && n > num(f.get("max"), 999999))) {
                        errors.put(key, label + " is outside the allowed range.");
                    } else {
                        clean.put(key, n);
                    }
                } catch (Exception ex) {
                    errors.put(key, label + " must be a valid number.");
                }
            } else if (f.get("minLength") != null && v.length() < num(f.get("minLength"), 0)) {
                errors.put(key, label + " is too short.");
            } else if (f.get("maxLength") != null && v.length() > num(f.get("maxLength"), 10000)) {
                errors.put(key, label + " is too long.");
            } else {
                clean.put(key, val);
            }
        }

        if (!errors.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Please correct the highlighted form errors.", "fieldErrors", errors));
        }

        String nameKey = fields.stream()
                .filter(f -> "fullName".equals(str(f.get("key"))) || str(f.get("label")).toLowerCase().contains("name"))
                .map(f -> str(f.get("key")))
                .findFirst()
                .orElse("fullName");
        String emailKey = fields.stream()
                .filter(f -> "email".equals(str(f.get("type"))) || "email".equals(str(f.get("key"))))
                .map(f -> str(f.get("key")))
                .findFirst()
                .orElse("email");
        String phoneKey = fields.stream()
                .filter(f -> "phone".equals(str(f.get("type"))) || "phone".equals(str(f.get("key"))))
                .map(f -> str(f.get("key")))
                .findFirst()
                .orElse("phone");

        String name = str(clean.getOrDefault(nameKey, clean.getOrDefault("fullName", "Registered Attendee")));
        String email = str(clean.getOrDefault(emailKey, "")).toLowerCase();
        String phone = str(clean.getOrDefault(phoneKey, ""));

        if (!email.isBlank() && regsForEvent(eid).stream().anyMatch(x -> email.equalsIgnoreCase(str(x.get("participantEmail"))) && "CONFIRMED".equals(x.get("status")))) {
            return error(HttpStatus.CONFLICT, "You have already registered for this event.");
        }

        int eventCap = num(e.get("maximumCapacity"), 100);
        int ticketTotal = ticketsFor(eid).stream().mapToInt(x -> num(x.get("totalQuantity"), 0)).sum();
        int cap = ticketTotal > 0 ? Math.min(eventCap, ticketTotal) : eventCap;
        if (e.get("reservedCount") == null) {
            long current = regsForEvent(eid).stream().filter(x -> "CONFIRMED".equals(x.get("status"))).count();
            mongo.updateFirst(
                    Query.query(Criteria.where("_id").is(eid).and("reservedCount").exists(false)),
                    new Update().set("reservedCount", current),
                    "events"
            );
        }

        Query eventQ = Query.query(new Criteria().andOperator(
                Criteria.where("_id").is(eid),
                new Criteria().orOperator(Criteria.where("reservedCount").lt(cap), Criteria.where("reservedCount").exists(false))
        ));
        var eventUpdate = mongo.updateFirst(eventQ, new Update().inc("reservedCount", 1), "events");
        if (eventUpdate.getModifiedCount() != 1) {
            return error(HttpStatus.CONFLICT, "All seats for this event are currently full.");
        }

        Map<String, Object> t = doc("ticketCategories", ticketId);
        if (t == null || !eid.equals(str(t.get("eventId")))) {
            mongo.updateFirst(Query.query(Criteria.where("_id").is(eid)), new Update().inc("reservedCount", -1), "events");
            return error(HttpStatus.BAD_REQUEST, "Invalid ticket category.");
        }

        int registeredQuantity = num(t.get("registeredQuantity"), 0);
        int totalQuantity = num(t.get("totalQuantity"), 0);
        if (registeredQuantity >= totalQuantity) {
            mongo.updateFirst(Query.query(Criteria.where("_id").is(eid)), new Update().inc("reservedCount", -1), "events");
            return error(HttpStatus.CONFLICT, "Selected ticket category is sold out.");
        }

        Query tq = Query.query(
                Criteria.where("_id").is(ticketId)
                        .and("eventId").is(eid)
                        .and("registeredQuantity").is(registeredQuantity)
        );
        var ticketUpdate = mongo.updateFirst(tq, new Update().inc("registeredQuantity", 1), "ticketCategories");
        if (ticketUpdate.getModifiedCount() != 1) {
            mongo.updateFirst(Query.query(Criteria.where("_id").is(eid)), new Update().inc("reservedCount", -1), "events");
            return error(HttpStatus.CONFLICT, "Ticket availability changed. Please try again.");
        }

        Map<String, Object> reg = new LinkedHashMap<>();
        reg.put("_id", oid());
        reg.put("registrationId", "EVH-" + LocalDate.now().getYear() + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        reg.put("eventId", eid);
        reg.put("eventName", e.get("eventName"));
        reg.put("eventSlug", slug);
        reg.put("organizationId", e.get("organizationId"));
        reg.put("ticketCategoryId", ticketId);
        reg.put("ticketCategoryName", t.get("categoryName"));
        reg.put("participantName", name);
        reg.put("participantEmail", email);
        reg.put("participantPhone", phone);
        reg.put("participantDetails", clean);
        reg.put("registrationDate", now());
        reg.put("status", "CONFIRMED");
        reg.put("qrCodeDataUrl", qrDataUrl("EventHub Registration: " + reg.get("registrationId") + " | Event: " + slug + " | Ticket: " + t.get("categoryName") + " | Attendee: " + name));
        save("registrations", reg);

        Map<String, Object> delivery = emailService.send(
                email, name, str(reg.get("registrationId")), str(e.get("eventName")),
                str(e.get("eventDate")), str(e.get("startTime")), str(e.get("endTime")),
                str(e.get("venue")), str(t.get("categoryName")), str(m(e.get("contactInformation")).get("email"))
        );
        reg.put("emailDelivery", delivery);
        save("registrations", reg);

        long count = regsForEvent(eid).stream().filter(x -> "CONFIRMED".equals(x.get("status"))).count();
        return ResponseEntity.status(201).body(Map.of(
                "message", "Registration successful.",
                "registration", reg,
                "event", e,
                "availability", availability(e, ticketsFor(eid), count)
        ));
    }

    @GetMapping("/admin/status")
    public Map<String, Object> adminStatus() {
        long count = mongo.count(new Query(), "admins");
        return Map.of(
                "needsBootstrap", envAdminEmail.isBlank() && count == 0,
                "authSource", !envAdminEmail.isBlank() ? "env" : count > 0 ? "database" : "unclaimed"
        );
    }

    @PostMapping("/admin/bootstrap")
    public ResponseEntity<?> adminBootstrap(@RequestBody Map<String, Object> b) {
        if (!envAdminEmail.isBlank() || mongo.count(new Query(), "admins") > 0) {
            return error(HttpStatus.FORBIDDEN, "Platform administrator has already been initialized.");
        }
        String email = str(b.get("email")).toLowerCase();
        String password = str(b.get("password"));
        if (!validEmail(email) || password.length() < 8 || str(b.get("name")).length() < 2) {
            return error(HttpStatus.BAD_REQUEST, "Name, valid email, and password (8+ characters) are required.");
        }
        Map<String, Object> a = new LinkedHashMap<>();
        a.put("_id", oid());
        a.put("name", b.get("name"));
        a.put("email", email);
        a.put("passwordHash", encoder.encode(password));
        a.put("role", "ADMIN");
        a.put("active", true);
        a.put("createdAt", now());
        save("admins", a);
        return ResponseEntity.status(201).body(Map.of(
                "token", tokens.create(str(a.get("_id")), "ADMIN", email, null),
                "admin", adminPublic(a)
        ));
    }

    private Map<String, Object> adminPublic(Map<String, Object> a) {
        Map<String, Object> x = new LinkedHashMap<>(a);
        x.remove("passwordHash");
        return x;
    }

    @PostMapping("/admin/login")
    public ResponseEntity<?> adminLogin(@RequestBody Map<String, Object> b) {
        String email = str(b.get("email")).toLowerCase();
        String password = str(b.get("password"));
        if (!envAdminEmail.isBlank()) {
            if (email.equals(envAdminEmail.toLowerCase()) && password.equals(envAdminPassword)) {
                Map<String, Object> a = Map.of(
                        "_id", "env-admin",
                        "name", "Platform Administrator",
                        "email", email,
                        "role", "ADMIN",
                        "active", true,
                        "createdAt", now()
                );
                return ResponseEntity.ok(Map.of("token", tokens.create("env-admin", "ADMIN", email, null), "admin", a));
            }
            return error(HttpStatus.UNAUTHORIZED, "Invalid administrator credentials.");
        }
        Map<String, Object> a = m(mongo.findOne(Query.query(Criteria.where("email").is(email)), Map.class, "admins"));
        if (a.isEmpty() || !bool(a.get("active")) || !encoder.matches(password, str(a.get("passwordHash")))) {
            return error(HttpStatus.UNAUTHORIZED, "Invalid administrator credentials.");
        }
        return ResponseEntity.ok(Map.of(
                "token", tokens.create(str(a.get("_id")), "ADMIN", email, null),
                "admin", adminPublic(a)
        ));
    }

    @GetMapping("/admin/stats")
    public Map<String, Object> adminStats(HttpServletRequest r) {
        principal(r, "ADMIN");
        List> o = all("organizations", new Query());
        List> e = all("events", new Query());
        List> regs = all("registrations", new Query());
        return Map.of(
                "totalOrganizations", o.size(),
                "activeOrganizations", o.stream().filter(x -> "ACTIVE".equals(x.get("status"))).count(),
                "totalEvents", e.size(),
                "publishedEvents", e.stream().filter(x -> bool(x.get("published")) && !bool(x.get("takenDownByAdmin"))).count(),
                "totalRegistrations", regs.stream().filter(x -> "CONFIRMED".equals(x.get("status"))).count(),
                "registrationsByDate", List.of()
        );
    }

    @GetMapping("/admin/organizations")
    public Map<String, Object> adminOrgs(HttpServletRequest r) {
        principal(r, "ADMIN");
        return response("organizations", all("organizations", new Query()).stream().map(this::orgPublic).toList());
    }

    @PostMapping("/admin/organizations")
    public ResponseEntity<?> adminCreateOrg(HttpServletRequest r, @RequestBody Map<String, Object> b) {
        principal(r, "ADMIN");
        String email = str(b.get("email")).toLowerCase();
        if (!validEmail(email) || str(b.get("password")).length() < 8) {
            return error(HttpStatus.BAD_REQUEST, "Valid email and password (8+ characters) are required.");
        }
        Map<String, Object> o = new LinkedHashMap<>(b);
        o.remove("password");
        o.put("_id", oid());
        o.put("email", email);
        o.put("passwordHash", encoder.encode(str(b.get("password"))));
        o.put("status", str(b.getOrDefault("status", "ACTIVE")));
        o.put("createdAt", now());
        o.put("updatedAt", now());
        save("organizations", o);
        return ResponseEntity.status(201).body(response("organization", orgPublic(o)));
    }

    @PatchMapping("/admin/organizations/{id}/status")
    public ResponseEntity<?> adminOrgStatus(HttpServletRequest r, @PathVariable String id, @RequestBody Map<String, Object> b) {
        principal(r, "ADMIN");
        Map<String, Object> o = doc("organizations", id);
        if (o == null) {
            return error(HttpStatus.NOT_FOUND, "Organization not found.");
        }
        o.put("status", "INACTIVE".equalsIgnoreCase(str(b.get("status"))) || Boolean.FALSE.equals(b.get("active")) ? "INACTIVE" : "ACTIVE");
        o.put("updatedAt", now());
        save("organizations", o);
        return ResponseEntity.ok(response("organization", orgPublic(o)));
    }

    @DeleteMapping("/admin/organizations/{id}")
    public ResponseEntity<?> adminDeleteOrg(HttpServletRequest r, @PathVariable String id) {
        principal(r, "ADMIN");
        List> ev = eventsFor(id);
        List<String> ids = ev.stream().map(x -> str(x.get("_id"))).toList();
        mongo.remove(Query.query(Criteria.where("_id").is(id)), "organizations");
        mongo.remove(Query.query(Criteria.where("organizationId").is(id)), "events");
        mongo.remove(Query.query(Criteria.where("organizationId").is(id)), "registrations");
        if (!ids.isEmpty()) {
            mongo.remove(Query.query(Criteria.where("eventId").in(ids)), "registrationForms");
            mongo.remove(Query.query(Criteria.where("eventId").in(ids)), "ticketCategories");
            mongo.remove(Query.query(Criteria.where("eventId").in(ids)), "registrations");
        }
        return ResponseEntity.ok(Map.of("deleted", true, "message", "Organization deleted."));
    }

    @GetMapping("/admin/events")
    public Map<String, Object> adminEvents(HttpServletRequest r) {
        principal(r, "ADMIN");
        List> result = all("events", new Query())
                .stream()
                .map(this::enrichEvent)
                .collect(Collectors.toList());
        for (Map<String, Object> e : result) {
            Map<String, Object> o = doc("organizations", str(e.get("organizationId")));
            if (o != null) {
                e.put("organizationName", o.get("organizationName"));
            }
        }
        return response("events", result);
    }

    @PatchMapping("/admin/events/{id}/takedown")
    public ResponseEntity<?> takedown(HttpServletRequest r, @PathVariable String id, @RequestBody Map<String, Object> b) {
        principal(r, "ADMIN");
        Map<String, Object> e = doc("events", id);
        if (e == null) {
            return error(HttpStatus.NOT_FOUND, "Event not found.");
        }
        boolean down = !Boolean.FALSE.equals(b.get("takenDown"));
        e.put("takenDownByAdmin", down);
        e.put("takedownReason", down ? str(b.get("reason")) : "");
        e.put("published", !down);
        save("events", e);
        return ResponseEntity.ok(response("event", e));
    }

    @PostMapping("/admin/events")
    public ResponseEntity<?> adminEventCreate(HttpServletRequest r, @RequestBody Map<String, Object> b) {
        principal(r, "ADMIN");
        String hostOrgId = str(b.get("organizationId")).trim();
        Map<String, Object> o = doc("organizations", hostOrgId);
        if (o == null) {
            return error(HttpStatus.BAD_REQUEST, "Please select a valid host organization.");
        }
        Map<String, Object> e = createEventDoc(b, hostOrgId, o);
        save("events", e);
        ensureForm(str(e.get("_id")));
        ensureDefaultTickets(str(e.get("_id")), num(e.get("maximumCapacity"), 100));
        return ResponseEntity.status(201).body(response("event", e));
    }

    @DeleteMapping("/admin/events/{id}")
    public ResponseEntity<?> adminDeleteEvent(HttpServletRequest r, @PathVariable String id) {
        principal(r, "ADMIN");
        mongo.remove(Query.query(Criteria.where("_id").is(id)), "events");
        mongo.remove(Query.query(Criteria.where("eventId").is(id)), "registrationForms");
        mongo.remove(Query.query(Criteria.where("eventId").is(id)), "ticketCategories");
        mongo.remove(Query.query(Criteria.where("eventId").is(id)), "registrations");
        return ResponseEntity.ok(Map.of("message", "Event deleted."));
    }

    @PostMapping({"/uploads", "/public/uploads"})
    public ResponseEntity<?> upload(@RequestBody Map<String, Object> b, HttpServletRequest r) {
        boolean publicUpload = r.getRequestURI().endsWith("/public/uploads");
        String organizationId = publicUpload ? null : orgId(r);
        String path = str(b.get("dataUrl"));
        var matcher = Pattern.compile("^data:(image/(?:jpeg|jpg|png|webp|gif)|application/pdf);base64,([A-Za-z0-9+/=]+)$").matcher(path);
        if (!matcher.matches()) {
            return error(HttpStatus.BAD_REQUEST, "Unsupported or invalid upload. Allowed: JPEG, PNG, WEBP, GIF and PDF.");
        }
        try {
            byte[] bytes = Base64.getDecoder().decode(matcher.group(2));
            if (bytes.length == 0 || bytes.length > 4 * 1024 * 1024) {
                return error(HttpStatus.BAD_REQUEST, "File must be between 1 byte and 4 MB.");
            }
            String contentType = matcher.group(1);
            String folder = publicUpload ? "eventhub/public" : "eventhub/organizations/" + organizationId;
            Map<String, Object> uploaded = m(cloudinaryStorage.upload(bytes, contentType, folder));
            String secureUrl = str(uploaded.get("secure_url"));
            String publicId = str(uploaded.get("public_id"));
            String resourceType = str(uploaded.get("resource_type"));
            if (secureUrl.isBlank() || publicId.isBlank()) {
                return error(HttpStatus.BAD_GATEWAY, "Cloudinary did not return a valid asset URL.");
            }
            Map<String, Object> asset = new LinkedHashMap<>();
            asset.put("_id", oid());
            asset.put("publicId", publicId);
            asset.put("url", secureUrl);
            asset.put("resourceType", resourceType);
            asset.put("contentType", contentType);
            asset.put("organizationId", organizationId);
            asset.put("publicUpload", publicUpload);
            asset.put("createdAt", now());
            save("mediaAssets", asset);
            return ResponseEntity.ok(Map.of("url", secureUrl, "publicId", publicId));
        } catch (ResponseStatusException ex) {
            return error(HttpStatus.valueOf(ex.getStatusCode().value()), ex.getReason() == null ? "Upload failed." : ex.getReason());
        } catch (IllegalArgumentException ex) {
            return error(HttpStatus.BAD_REQUEST, "Invalid base64 upload data.");
        } catch (Exception ex) {
            return error(HttpStatus.BAD_GATEWAY, "Cloudinary upload failed.");
        }
    }

    @DeleteMapping("/uploads")
    public ResponseEntity<?> deleteUpload(@RequestParam String publicId, HttpServletRequest r) {
        String organizationId = orgId(r);
        Map<String, Object> asset = doc("mediaAssets", mongo.findOne(
                Query.query(Criteria.where("publicId").is(publicId).and("organizationId").is(organizationId)),
                Map.class,
                "mediaAssets"
        ) != null ? str(m(mongo.findOne(
                Query.query(Criteria.where("publicId").is(publicId).and("organizationId").is(organizationId)),
                Map.class,
                "mediaAssets"
        )).get("_id")) : "");
        if (asset == null) {
            return error(HttpStatus.NOT_FOUND, "Uploaded asset not found for this organization.");
        }
        cloudinaryStorage.delete(publicId, str(asset.get("resourceType")));
        mongo.remove(Query.query(Criteria.where("_id").is(str(asset.get("_id")))), "mediaAssets");
        return ResponseEntity.ok(Map.of("deleted", true));
    }
}