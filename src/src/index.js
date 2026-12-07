export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (!url.pathname.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }

    const headers = {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    };

    try {
      if (url.pathname === "/api/listings" && request.method === "GET") {
        const result = await env.DB.prepare(
          `SELECT id, title, description, price, category, contact
           FROM listings ORDER BY created_at DESC`
        ).all();

        const listings = result.results.map(item => ({
          id: item.id,
          icon: "🛍️",
          title: { en: item.title, ku: item.title, ar: item.title },
          desc: { en: item.description, ku: item.description, ar: item.description },
          price: item.price,
          cat: item.category,
          contact: item.contact
        }));

        return Response.json(listings, { headers });
      }

      if (url.pathname === "/api/listings" && request.method === "POST") {
        const data = await request.json();

        const title = String(data.title || "").trim();
        const description = String(data.description || "").trim();
        const price = Number(data.price);
        const category = String(data.category || "");
        const contact = String(data.contact || "").trim();

        const allowedCategories = [
          "electronics", "home", "services", "fashion"
        ];

        if (
          !title || title.length > 70 ||
          !description || description.length > 280 ||
          !Number.isFinite(price) || price <= 0 ||
          !allowedCategories.includes(category) ||
          !contact || contact.length > 100
        ) {
          return Response.json(
            { error: "Invalid listing information" },
            { status: 400, headers }
          );
        }

        const id = crypto.randomUUID();

        await env.DB.prepare(
          `INSERT INTO listings
           (id, title, description, price, category, contact, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          id, title, description, String(price),
          category, contact, Date.now()
        ).run();

        return Response.json(
          { success: true, id },
          { status: 201, headers }
        );
      }

      return Response.json(
        { error: "Not found" },
        { status: 404, headers }
      );

    } catch (error) {
      return Response.json(
        { error: "Server error" },
        { status: 500, headers }
      );
    }
  }
};
