function initManufacturingLocator() {
  const cfg = {
    center: [-40, 35],         // [lng, lat] the globe opens on
    globeFill: 0.85,           // overview globe diameter, as a share of the map pane
    selectedZoom: 6,
    selectedZoomMobile: 4.5,
    regionMaxZoom: 3.5,        // small screens: closest zoom when showing a whole region
    maxZoom: 9,
    flyToDuration: 2000,
    pinHitRadius: 36,          // how close (px) the pointer must be to a pin's center
    groupDistance: 52,         // pins closer than this (px) become one marker with a count
    fadeDuration: 300,         // ms, for pins joining into and splitting out of groups
    selectedGap: 84,           // room (px) a selected pin needs so its label covers no neighbor
    autoRotate: true,
    secondsPerRevolution: 120,
    maxSpinZoom: 5,            // no spinning at or above this zoom
    slowSpinZoom: 3,           // spinning starts slowing down here
    cooperativeGestures: true, // needs Ctrl/Cmd + scroll to zoom, two fingers on touch
    colors: { land: "#e2e2e2", water: "#ffffff", border: "#ffffff" },
  };

  // Free vector tiles: no account or API key
  const mapStyle = {
    version: 8,
    projection: { type: "globe" },
    sources: {
      openmaptiles: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
    },
    layers: [
      { id: "land", type: "background", paint: { "background-color": cfg.colors.land } },
      {
        id: "water",
        type: "fill",
        source: "openmaptiles",
        "source-layer": "water",
        filter: ["!=", ["get", "brunnel"], "tunnel"],
        paint: { "fill-color": cfg.colors.water },
      },
      {
        id: "borders",
        type: "line",
        source: "openmaptiles",
        "source-layer": "boundary",
        filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]],
        paint: { "line-color": cfg.colors.border, "line-width": 1 },
      },
    ],
  };

  const wrapper = document.querySelector("[data-locator-init]");
  if (!wrapper || wrapper.dataset.locatorInit === "initialized") return;

  const mapEl = wrapper.querySelector("[data-locator-map]");
  wrapper.style.setProperty("--marker-fade", `${cfg.fadeDuration}ms`);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSmall = () => window.matchMedia("(max-width: 991px)").matches;

  let region = "";           // the continent shown on small screens
  placeGlobe();
  const locations = renderCards();
  renderRegions();
  wrapper.dataset.locatorInit = "initialized";
  if (typeof maplibregl === "undefined") return;

  let active = -1;
  let atOverview = true;
  let hovered = [];          // indexes of the highlighted locations
  let groupInView = false;   // zoomed in on a group, so the globe holds still
  let onHoverChange = () => {};

  const map = new maplibregl.Map({
    container: mapEl,
    style: mapStyle,
    ...overviewCamera(),
    maxZoom: cfg.maxZoom,
    attributionControl: false,
    cooperativeGestures: cfg.cooperativeGestures,
    locale: {
      "Map.Title": "Map of manufacturing locations. The list has the same locations.",
      "CooperativeGesturesHandler.MacHelpText": "⌘ + scroll to zoom",
      "CooperativeGesturesHandler.WindowsHelpText": "Ctrl + scroll to zoom",
      "CooperativeGesturesHandler.MobileHelpText": "Use two fingers to move",
    },
  });

  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-left");

  map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-left");

  // The map credit is required. On small screens it folds into its "i" button.
  map.once("load", () => {
    if (!isSmall()) return;
    setTimeout(() => {
      const credit = mapEl.querySelector(".maplibregl-ctrl-attrib");
      credit?.classList.remove("maplibregl-compact-show");
      credit?.removeAttribute("open");
    }, 4000);
  });

  const markers = initMarkers();
  initPinPointer();

  const drawer = initDrawer();

  locations.forEach(({ element }, index) => {
    element.addEventListener("click", (event) => {
      toggle(index);
      // Opened from the keyboard: carry on reading in the drawer
      if (active === index && (event.detail === 0 || isSmall())) drawer.focus();
    });
    element.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "touch") setHovered([index]);
    });
    element.addEventListener("pointerleave", () => setHovered([]));
  });

  // Keep the whole globe in view on resize, unless the user has moved on from it
  map.on("zoomstart", (event) => {
    if (event.originalEvent) atOverview = false;
  });
  map.on("resize", () => {
    if (!atOverview || map.isZooming()) return;
    map.jumpTo(isSmall() ? overviewCamera() : { zoom: overviewCamera().zoom });
  });

  // Turning a tablet can switch between the globe and the region view
  window.matchMedia("(max-width: 991px)").addEventListener("change", () => {
    setGroupInView(false);
    setActive(active);
    if (active === -1) {
      atOverview = true;
      map.jumpTo({ ...overviewCamera(), padding: { right: 0 } });
    }
  });

  if (cfg.autoRotate && !reducedMotion) map.once("load", initSpin);

  // Selecting the active location again returns to the full globe
  function toggle(index) {
    select(index === active ? -1 : index);
  }

  function select(index) {
    setActive(index);
    setGroupInView(false);
    atOverview = active === -1;

    if (atOverview) {
      moveTo({ ...overviewCamera(), padding: { right: 0 } });
      return;
    }

    const { lng, lat, element } = locations[active];
    if (!isSmall()) {
      element.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "nearest",
      });
    }
    moveTo({
      center: [lng, lat],
      padding: { right: drawer.mapPadding() },
      zoom: toMapZoom(markers.selectedZoom(active), lat),
    });
  }

  // Updates the list, pins and drawer without moving the map
  function setActive(index) {
    active = index;
    if (active !== -1) setRegion(locations[active].continent);
    wrapper.setAttribute("data-selected", String(active !== -1));
    locations.forEach(({ element }, i) => {
      const isActive = String(i === active);
      element.setAttribute("data-active", isActive);
      element.setAttribute("aria-current", isActive);
    });
    if (active === -1) drawer.close();
    else drawer.open(active);
    markers.closeList();
    markers.refresh();
  }

  // Small screens show one region at a time instead of the globe
  function selectRegion(name) {
    setRegion(name);
    select(-1);
  }

  function setRegion(name) {
    region = name;
    wrapper.querySelectorAll("[data-locator-region]").forEach((element) => {
      const isCurrent = String(element.getAttribute("data-locator-region") === region);
      if (element.matches("button")) element.setAttribute("aria-pressed", isCurrent);
      else element.setAttribute("data-current", isCurrent);
    });
  }

  function renderRegions() {
    const nav = wrapper.querySelector("[data-locator-regions]");
    const template = document.querySelector("[data-locator-region-template]");
    const counts = new Map();
    locations.forEach(({ continent }) => counts.set(continent, (counts.get(continent) || 0) + 1));

    counts.forEach((count, name) => {
      const button = template.content.firstElementChild.cloneNode(true);
      button.setAttribute("data-locator-region", name);
      button.querySelector("[data-locator-region-name]").textContent = name;
      button.querySelector("[data-locator-region-count]").textContent = count;
      button.addEventListener("click", () => selectRegion(name));
      nav.append(button);
    });
    // Opens on the region with the most locations
    const [first] = [...counts].sort((a, b) => b[1] - a[1]);
    if (first) setRegion(first[0]);
  }

  // The locations that "previous" and "next" step through
  function currentIndexes() {
    const all = locations.map((_, index) => index);
    return isSmall() ? all.filter((index) => locations[index].continent === region) : all;
  }

  function setGroupInView(value) {
    groupInView = value;
    wrapper.setAttribute("data-group-in-view", String(value));
  }

  // On smaller screens the map sits above the region buttons and the list. Moving it
  // in the document keeps the reading and focus order the same as the visual order.
  function placeGlobe() {
    const main = wrapper.querySelector("[data-locator-main]");
    const small = window.matchMedia("(max-width: 991px)");
    const place = () => {
      if (small.matches) wrapper.querySelector("[data-locator-regions]").before(main);
      else wrapper.querySelector("[data-locator-inner]").append(main);
    };
    small.addEventListener("change", place);
    place();
  }

  // Hovering a pin or its row in the list highlights both. A group highlights
  // the rows of every location in it.
  function setHovered(indexes) {
    if (indexes.join() === hovered.join()) return;
    hovered = indexes;
    locations.forEach(({ element }, i) => {
      element.setAttribute("data-hover", String(hovered.includes(i)));
    });
    markers.refresh();
    onHoverChange();
  }

  // A drawer over the map on large screens, a panel from the bottom on small ones
  function initDrawer() {
    const el = wrapper.querySelector("[data-locator-drawer]");
    const get = (name) => wrapper.querySelector(`[data-locator-drawer-${name}]`);
    const status = wrapper.querySelector("[data-locator-status]");
    const isOpen = () => wrapper.getAttribute("data-drawer") === "open";
    let returnTo = null; // scroll position to go back to when the panel closes

    const setText = (name, text) => {
      get(name).textContent = text || "";
      get(name).hidden = !text;
    };

    const step = (by) => {
      const indexes = currentIndexes();
      const next = (indexes.indexOf(active) + by + indexes.length) % indexes.length;
      select(indexes[next]);
      const { facility, name } = locations[active];
      status.textContent = `${facility || name}, ${next + 1} of ${indexes.length}`;
    };

    const dismiss = () => {
      if (!isOpen()) return;
      const row = active === -1 ? null : locations[active].element;
      const hadFocus = el.contains(document.activeElement);
      if (row) select(-1);
      else close();
      if (hadFocus) {
        const target = row || wrapper.querySelector('.regions__button[aria-pressed="true"]');
        target.focus({ preventScroll: true });
      }
    };

    get("prev").addEventListener("click", () => step(-1));
    get("next").addEventListener("click", () => step(1));
    get("close").addEventListener("click", dismiss);
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (groupInView) select(-1);
      else dismiss();
    });
    locations.forEach(({ element }) => element.setAttribute("aria-haspopup", "dialog"));
    initSwipe();

    // Swiping the panel's top bar down closes it
    function initSwipe() {
      const bar = get("bar");
      let start = null;
      const distance = (event) => Math.max(0, event.clientY - start);
      const end = () => {
        start = null;
        el.style.transform = "";
        el.style.transition = "";
      };
      bar.addEventListener("pointerdown", (event) => {
        if (!isSmall() || event.target.closest("button")) return;
        start = event.clientY;
        bar.setPointerCapture(event.pointerId);
        el.style.transition = "none";
      });
      bar.addEventListener("pointermove", (event) => {
        if (start !== null) el.style.transform = `translateY(${distance(event)}px)`;
      });
      bar.addEventListener("pointerup", (event) => {
        if (start === null) return;
        const moved = distance(event);
        end();
        if (moved > 80) dismiss();
      });
      bar.addEventListener("pointercancel", end);
    }

    const scrollPage = (top) =>
      window.scrollTo({ top, behavior: reducedMotion ? "auto" : "smooth" });

    function show() {
      const wasOpen = isOpen();
      wrapper.setAttribute("data-drawer", "open");
      get("scroll").scrollTop = 0;
      if (!isSmall()) {
        returnTo = null;
        return;
      }
      // Bring the map to the top and give the panel the space below it
      const top = mapEl.getBoundingClientRect().top + window.scrollY - 8;
      const mapBottom = mapEl.getBoundingClientRect().bottom + window.scrollY;
      wrapper.style.setProperty("--panel-space", `${Math.round(mapBottom - top + 8)}px`);
      if (!wasOpen || returnTo === null) returnTo = window.scrollY;
      scrollPage(top);
    }

    function close() {
      if (!isOpen()) return;
      wrapper.setAttribute("data-drawer", "closed");
      status.textContent = "";
      if (returnTo !== null && isSmall()) scrollPage(returnTo);
      returnTo = null;
    }

    function render(location, index) {
      const { facility, image, types = [], specialization, address = [] } = location;
      const indexes = currentIndexes();
      // Same order for every location, most useful first
      const facts = [
        ["Specialization", specialization],
        ["Products", location.products],
        ["Brand", location.brand],
        ["Formerly", location.formerly],
        [location.addressLabel || "Address", address.join("\n")],
      ].filter(([, value]) => value);

      el.setAttribute("data-view", "details");
      get("sites").hidden = true;
      get("counter").textContent = `${indexes.indexOf(index) + 1} of ${indexes.length}`;
      setText("title", facility || placeName(location));
      setText("place", facility && placeName(location));

      get("figure").hidden = !image;
      if (image) get("image").src = image;
      else get("image").removeAttribute("src");
      get("image").alt = location.caption ? "" : location.imageAlt || facility || location.name;
      setText("caption", location.caption);

      get("types").hidden = !types.length;
      get("types").replaceChildren(...types.map((type) => textElement("li", type)));

      get("facts").hidden = !facts.length;
      get("facts").replaceChildren(
        ...facts.map(([label, value]) => {
          const row = document.createElement("div");
          row.append(textElement("dt", label), textElement("dd", value));
          return row;
        })
      );

      get("empty").hidden = Boolean(types.length || facts.length);
      get("directions").hidden = false;
      get("directions").href = mapsUrl(location);
    }

    // For a group that can't be separated by zooming: its sites, to choose from
    function renderSites(indexes) {
      el.setAttribute("data-view", "sites");
      ["figure", "place", "types", "facts", "empty", "directions"].forEach((name) => { get(name).hidden = true; });
      get("counter").textContent = "";
      setText("title", `${indexes.length} locations`);
      get("sites").hidden = false;
      get("sites").replaceChildren(
        ...indexes.map((index) => {
          const { facility, name } = locations[index];
          const button = document.createElement("button");
          button.type = "button";
          button.className = "drawer__site";
          const place = textElement("span", placeName(locations[index]));
          button.append(textElement("strong", facility || name), place);
          button.addEventListener("click", () => {
            select(index);
            focus();
          });
          const row = document.createElement("li");
          row.append(button);
          return row;
        })
      );
    }

    function focus() {
      get("title").focus({ preventScroll: true });
    }

    return {
      open(index) {
        render(locations[index], index);
        show();
      },
      openSites(indexes) {
        renderSites(indexes);
        show();
        focus();
      },
      close,
      focus,
      // Keeps the selected pin centered in the part of the map left uncovered
      mapPadding() {
        if (isSmall()) return 0;
        const covered = el.offsetWidth + 16;
        return mapEl.offsetWidth - covered >= 160 ? covered : 0;
      },
    };
  }

  function textElement(tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
  }

  // Searches for the address, because lat / lng may only point at the town
  function mapsUrl({ mapSearch, address = [], lat, lng }) {
    const query = mapSearch || address.join(", ") || `${lat},${lng}`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }

  function placeName({ name, country }) {
    return country ? `${name}, ${country}` : name;
  }

  function moveTo(camera) {
    if (reducedMotion) map.jumpTo(camera);
    else map.flyTo({ ...camera, duration: cfg.flyToDuration });
  }

  // On a globe, MapLibre draws the same zoom level larger the further you are
  // from the equator. These convert to and from a zoom with a constant globe size.
  function toMapZoom(zoom, lat) {
    return zoom + Math.log2(Math.cos((lat * Math.PI) / 180));
  }

  function toGlobeZoom(zoom, lat) {
    return zoom - Math.log2(Math.cos((lat * Math.PI) / 180));
  }

  // Fits the locations of the current region, leaving room for the zoom buttons
  function regionCamera() {
    const places = locations.filter(({ continent }) => continent === region);
    const middle = (values) => (Math.min(...values) + Math.max(...values)) / 2;
    const center = {
      lat: middle(places.map(({ lat }) => lat)),
      lng: middle(places.map(({ lng }) => lng)),
    };
    const rad = Math.PI / 180;
    const points = places.map(({ lat, lng }) => {
      const turn = (lng - center.lng) * rad;
      return {
        x: Math.cos(lat * rad) * Math.sin(turn),
        y: Math.sin(lat * rad) * Math.cos(center.lat * rad)
          - Math.cos(lat * rad) * Math.sin(center.lat * rad) * Math.cos(turn),
      };
    });
    const half = (axis) => Math.max(1e-6, ...points.map((point) => Math.abs(point[axis])));
    const radius = Math.min(
      (mapEl.offsetWidth / 2 - 64) / half("x"),
      (mapEl.offsetHeight / 2 - 44) / half("y")
    );
    const zoom = Math.min(cfg.regionMaxZoom, Math.log2((2 * Math.PI * radius) / 512));
    return { center: [center.lng, center.lat], zoom: toMapZoom(zoom, center.lat) };
  }

  function overviewCamera() {
    if (isSmall()) return regionCamera();
    const height = mapEl.offsetHeight;
    const visible = (cfg.globeFill * Math.min(mapEl.offsetWidth, height)) / 2;
    // Perspective makes the globe's outline smaller than its true radius.
    // This solves for the radius that gives the outline we want.
    const k = (2 * visible ** 2) / (3 * height);
    const radius = k + Math.hypot(k, visible);
    const zoom = Math.log2((2 * Math.PI * radius) / 512);
    return { center: cfg.center, zoom: toMapZoom(zoom, cfg.center[1]) };
  }

  function renderCards() {
    const list = wrapper.querySelector("[data-locator-list]");
    const template = document.querySelector("[data-locator-item-template]");
    const groupTemplate = document.querySelector("[data-locator-group-template]");
    const groups = new Map();
    const valid = (window.LOCATIONS || []).filter(
      ({ lat, lng }) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90
    );

    return valid.map((location) => {
      const row = template.content.firstElementChild.cloneNode(true);
      const element = row.querySelector("[data-locator-item]");
      element.setAttribute("data-locator-id", location.id);
      element.setAttribute("data-locator-lat", location.lat);
      element.setAttribute("data-locator-lng", location.lng);
      element.querySelector("[data-locator-item-name]").textContent = location.name;
      element.querySelector("[data-locator-item-country]").textContent =
        location.country ? `, ${location.country}` : "";

      if (!groups.has(location.continent)) {
        const group = groupTemplate.content.firstElementChild.cloneNode(true);
        group.setAttribute("data-locator-region", location.continent);
        group.querySelector("[data-locator-group-name]").textContent = location.continent;
        group.querySelector("[data-locator-group-items]").setAttribute("aria-label", location.continent);
        list.appendChild(group);
        groups.set(location.continent, group.querySelector("[data-locator-group-items]"));
      }
      groups.get(location.continent).appendChild(row);
      return { ...location, element };
    });
  }

  // Pins that would overlap are shown as one marker with a count. Grouping depends
  // only on the zoom level, so groups don't change while the globe turns.
  function initMarkers() {
    const template = document.querySelector("[data-locator-marker-template]");
    const root = buildGroups();
    let shown = [];
    let list = null;
    let listNode = null;

    // Globe radius in px at a constant-size zoom, and back
    const toRadius = (zoom) => (512 * 2 ** zoom) / (2 * Math.PI);
    const toZoom = (radius) => Math.log2((2 * Math.PI * radius) / 512);
    const maxRadius = (lat) => toRadius(toGlobeZoom(cfg.maxZoom, lat));
    const splitRadius = (node) => cfg.groupDistance / node.distance;
    const canSplit = (node) => splitRadius(node) < maxRadius(node.lat);
    const baseZoom = () => (isSmall() ? cfg.selectedZoomMobile : cfg.selectedZoom);

    function createMarker(node) {
      const element = template.content.firstElementChild.cloneNode(true);
      if (node.children) {
        const count = textElement("span", node.members.length);
        count.className = "globe-marker__count";
        element.querySelector("[data-locator-marker-pin]").replaceChildren(count);
      } else {
        element.setAttribute("data-locator-marker", locations[node.members[0]].id);
      }
      // Pins on the far side of the globe are hidden
      node.marker = new maplibregl.Marker({ element, anchor: "center", opacityWhenCovered: "0" })
        .setLngLat([node.lng, node.lat]);
      node.element = element;
    }

    // The fade is on the pin inside the marker, because MapLibre sets the marker's
    // own opacity to hide it behind the globe
    function fadeIn(node) {
      if (!node.marker) createMarker(node);
      clearTimeout(node.removal);
      if (!node.element.isConnected) {
        node.marker.addTo(map);
        node.element.getBoundingClientRect(); // start the transition from hidden
      }
      node.element.setAttribute("data-shown", "true");
    }

    function fadeOut(node) {
      node.element.setAttribute("data-shown", "false");
      node.element.setAttribute("data-label", "false");
      clearTimeout(node.removal);
      node.removal = setTimeout(() => node.marker.remove(), cfg.fadeDuration);
    }

    // Walks down from the whole set, splitting each group that has room to split
    function visibleNodes(node, radius) {
      if (!node) return [];
      if (!node.children || node.distance * radius < cfg.groupDistance) return [node];
      return node.children.flatMap((child) => visibleNodes(child, radius));
    }

    function update() {
      const radius = toRadius(toGlobeZoom(map.getZoom(), map.getCenter().lat));
      const next = visibleNodes(root, radius);
      if (next.length === shown.length && next.every((node, i) => node === shown[i])) return;
      shown.forEach((node) => { if (!next.includes(node)) fadeOut(node); });
      next.forEach((node) => { if (!shown.includes(node)) fadeIn(node); });
      shown = next;
      if (listNode && !shown.includes(listNode)) closeList();
      refresh();
    }

    // Only one label shows at a time, so labels can't overlap
    function refresh() {
      shown.forEach(({ members, element }) => {
        const highlighted = members.filter((i) => hovered.includes(i));
        const isActive = members.includes(active);
        const isHovered = highlighted.length > 0;
        const named = isHovered ? highlighted : isActive ? [active] : [];
        element.setAttribute("data-active", String(isActive));
        element.setAttribute("data-hover", String(isHovered));
        element.setAttribute("data-label", String(isHovered || (isActive && !hovered.length)));
        if (named.length) {
          element.querySelector("[data-locator-marker-name]").textContent =
            named.length > 2
              ? `${named.length} locations`
              : named.map((i) => locations[i].name).join(" and ");
        }
      });
    }

    // Zooms in until the group separates
    function openGroup(node) {
      if (!canSplit(node)) {
        if (!isSmall()) {
          openList(node);
          return;
        }
        if (active !== -1) setActive(-1);
        drawer.openSites(node.members);
        return;
      }
      if (active !== -1) setActive(-1);
      atOverview = false;

      const spread = Math.max(...node.members.map((i) => angleBetween(node, locations[i])));
      const room = Math.max(40, Math.min(mapEl.offsetWidth, mapEl.offsetHeight) / 2 - 56);
      const radius = Math.max(
        splitRadius(node) * 1.15,
        Math.min(room / spread, toRadius(baseZoom()))
      );
      moveTo({
        center: [node.lng, node.lat],
        padding: { right: 0 },
        zoom: Math.min(cfg.maxZoom, toMapZoom(toZoom(radius), node.lat)),
      });
      // After moveTo, because interrupting the spin fires a "moveend" of its own
      setGroupInView(true);
    }

    // For sites too close to separate even at the closest zoom
    function openList(node) {
      closeList();
      const items = document.createElement("ul");
      items.className = "group-list";
      node.members.forEach((index) => {
        const { facility, name } = locations[index];
        const button = textElement("button", facility ? `${facility}, ${name}` : name);
        button.type = "button";
        button.className = "group-list__item";
        button.addEventListener("click", () => {
          if (index === active) closeList();
          else select(index);
        });
        const row = document.createElement("li");
        row.append(button);
        items.append(row);
      });
      listNode = node;
      list = new maplibregl.Popup({ closeButton: false, offset: 28, maxWidth: "16rem" })
        .setLngLat([node.lng, node.lat])
        .setDOMContent(items)
        .addTo(map);
    }

    function closeList() {
      list?.remove();
      list = null;
      listNode = null;
    }

    // Closer than usual when a neighbor would otherwise be grouped or covered
    function selectedZoom(index) {
      const location = locations[index];
      const limit = maxRadius(location.lat);
      const distances = locations
        .filter((_, i) => i !== index)
        .map((other) => angleBetween(location, other))
        .filter((distance) => distance * limit > cfg.groupDistance);
      const needed = distances.length ? cfg.selectedGap / Math.min(...distances) : 0;
      return toZoom(Math.min(limit, Math.max(toRadius(baseZoom()), needed)));
    }

    map.on("move", update);
    map.on("resize", update);
    map.on("moveend", () => {
      // Zoomed back out by hand: let the globe turn again
      if (!groupInView) return;
      const overview = overviewCamera();
      const zoom = toGlobeZoom(map.getZoom(), map.getCenter().lat);
      if (zoom <= toGlobeZoom(overview.zoom, overview.center[1]) + 0.1) setGroupInView(false);
    });
    update();

    return { refresh, openGroup, closeList, selectedZoom, visible: () => shown };
  }

  // Joins the two closest locations or groups until one is left. The result is a
  // tree that can be cut at any zoom level.
  function buildGroups() {
    let nodes = locations.map(({ lat, lng }, index) => ({ lat, lng, members: [index] }));
    while (nodes.length > 1) {
      let best = { distance: Infinity };
      nodes.forEach((a, i) => {
        nodes.slice(i + 1).forEach((b) => {
          const distance = angleBetween(a, b);
          if (distance < best.distance) best = { a, b, distance };
        });
      });
      const { a, b, distance } = best;
      const members = [...a.members, ...b.members].sort((x, y) => x - y);
      const group = { ...midpoint(members), members, distance, children: [a, b] };
      nodes = nodes.filter((node) => node !== a && node !== b).concat(group);
    }
    return nodes[0];
  }

  function toVector({ lat, lng }) {
    const [y, x] = [lat, lng].map((degrees) => (degrees * Math.PI) / 180);
    return [Math.cos(y) * Math.cos(x), Math.cos(y) * Math.sin(x), Math.sin(y)];
  }

  // Angle in radians between two places, seen from the center of the earth
  function angleBetween(a, b) {
    const [u, v] = [toVector(a), toVector(b)];
    return 2 * Math.asin(Math.min(1, Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]) / 2));
  }

  function midpoint(members) {
    const [x, y, z] = members
      .map((i) => toVector(locations[i]))
      .reduce((sum, v) => sum.map((value, axis) => value + v[axis]));
    return {
      lat: (Math.atan2(z, Math.hypot(x, y)) * 180) / Math.PI,
      lng: (Math.atan2(y, x) * 180) / Math.PI,
    };
  }

  // Hovering and clicking use the nearest pin within reach, so there's no need
  // to be exactly on it, and pins that sit close together don't block each other.
  function initPinPointer() {
    const container = map.getCanvasContainer();
    let pointer = null;

    const nearestPin = (x, y) => {
      let nearest = null;
      let best = cfg.pinHitRadius;
      markers.visible().forEach((node) => {
        if (node.element.style.opacity === "0") return; // behind the globe
        const rect = node.element.getBoundingClientRect();
        const distance = Math.hypot(
          rect.left + rect.width / 2 - x,
          rect.top + rect.height / 2 - y
        );
        if (distance <= best) {
          best = distance;
          nearest = node;
        }
      });
      return nearest;
    };

    const update = () => {
      if (!pointer) return;
      setHovered(nearestPin(pointer.x, pointer.y)?.members ?? []);
      container.style.cursor = hovered.length ? "pointer" : "";
    };

    container.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      pointer = { x: event.clientX, y: event.clientY };
      update();
    });
    container.addEventListener("pointerleave", () => {
      pointer = null;
      setHovered([]);
    });
    map.on("move", update);

    map.on("click", ({ originalEvent }) => {
      const node = nearestPin(originalEvent.clientX, originalEvent.clientY);
      if (!node) return;
      if (node.children) {
        markers.openGroup(node);
        return;
      }
      const [index] = node.members;
      toggle(index);
      if (active === index && isSmall()) drawer.focus();
    });
  }

  function initSpin() {
    let interacting = false;
    let spinning = false;
    let paused = false;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "spin-toggle";
    const updateButton = () => {
      button.setAttribute("aria-label", paused ? "Resume rotation" : "Pause rotation");
      button.setAttribute("data-paused", String(paused));
    };
    button.innerHTML =
      '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" class="icon">' +
      '<path class="spin-toggle__pause" d="M4 3h3v10H4zM9 3h3v10H9z"/>' +
      '<path class="spin-toggle__play" d="M5 3l8 5-8 5z"/></svg>';
    button.addEventListener("click", () => {
      paused = !paused;
      updateButton();
      if (!paused) spin();
      else if (spinning) map.stop();
    });
    updateButton();
    map.addControl({
      onAdd() {
        const group = document.createElement("div");
        group.className = "maplibregl-ctrl maplibregl-ctrl-group spin-control";
        group.append(button);
        return group;
      },
      onRemove() {},
    }, "top-left");

    const spin = () => {
      const center = map.getCenter();
      const zoom = toGlobeZoom(map.getZoom(), center.lat);
      if (isSmall() || paused || interacting || hovered.length || map.isMoving() || zoom >= cfg.maxSpinZoom - 0.01) return;
      // A selected location stays put rather than drifting out of view
      if (active !== -1 || groupInView) return;

      let speed = 360 / cfg.secondsPerRevolution;
      if (zoom > cfg.slowSpinZoom) {
        speed *= (cfg.maxSpinZoom - zoom) / (cfg.maxSpinZoom - cfg.slowSpinZoom);
      }
      center.lng -= speed;
      map.easeTo({ center, duration: 1000, easing: (t) => t });
      spinning = true;
    };

    // "moveend" also fires when a new movement interrupts the spin. Waiting for
    // that call to finish lets isMoving() see it, so the spin never fights it.
    const resume = () => queueMicrotask(spin);

    ["mousedown", "touchstart"].forEach((type) =>
      map.on(type, () => { interacting = true; })
    );
    ["mouseup", "dragend", "touchend", "touchcancel"].forEach((type) =>
      map.on(type, () => { interacting = false; resume(); })
    );
    map.on("moveend", () => {
      spinning = false;
      resume();
    });

    // Hold the globe still while a pin is hovered
    onHoverChange = () => queueMicrotask(() => {
      if (!hovered.length) spin();
      else if (spinning) map.stop();
    });
    spin();
  }
}

document.addEventListener("DOMContentLoaded", initManufacturingLocator);
