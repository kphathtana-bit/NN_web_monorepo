// Supabase Edge Function: Sync Orders to Notion Database
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface OrderItem {
  name: string;
  quantity: number;
  price: number;
  color?: string | null;
  size?: string | null;
}

interface Payload {
  order_id: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  note?: string | null;
  total: number;
  status?: string;
  items: OrderItem[];
}

Deno.serve(async (req) => {
  // CORS preflight request
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const integrationToken = Deno.env.get('NOTION_INTEGRATION_TOKEN');
    const databaseId = Deno.env.get('NOTION_DATABASE_ID');

    if (!integrationToken || !databaseId) {
      console.warn('NOTION_INTEGRATION_TOKEN or NOTION_DATABASE_ID environment variables are missing.');
      return new Response(
        JSON.stringify({ 
          error: 'Notion configuration is missing. Sync skipped.', 
          configured: false 
        }), 
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    const body = (await req.json()) as Payload;
    const { order_id, customer_name, customer_phone, customer_address, note, total, status = 'pending', items } = body;

    const itemsSummary = items.map(i => 
      `${i.name}${i.color ? ` (${i.color})` : ''}${i.size ? ` [${i.size}]` : ''} x${i.quantity}`
    ).join(', ');

    // 1. Check if the order page already exists in Notion Database
    const queryUrl = `https://api.notion.com/v1/databases/${databaseId}/query`;
    const queryResp = await fetch(queryUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${integrationToken}`,
        'Notion-Version': '2022-06-28'
      },
      body: JSON.stringify({
        filter: {
          property: 'Name',
          title: {
            equals: order_id
          }
        }
      })
    });

    if (!queryResp.ok) {
      const errText = await queryResp.text();
      console.error('Notion Database Query Error:', errText);
      throw new Error(`Failed to query Notion database: ${errText}`);
    }

    const queryData = await queryResp.json();
    const existingPage = queryData.results?.[0];
    const pageId = existingPage?.id;

    // Define properties
    const properties: Record<string, any> = {
      "Name": {
        "title": [
          {
            "text": { "content": order_id }
          }
        ]
      },
      "Customer Name": {
        "rich_text": [
          {
            "text": { "content": customer_name }
          }
        ]
      },
      "Phone": {
        "phone_number": customer_phone
      },
      "Address": {
        "rich_text": [
          {
            "text": { "content": customer_address }
          }
        ]
      },
      "Total": {
        "number": total
      },
      "Status": {
        "select": {
          "name": status
        }
      },
      "Note": {
        "rich_text": [
          {
            "text": { "content": note || "" }
          }
        ]
      },
      "Items": {
        "rich_text": [
          {
            "text": { "content": itemsSummary }
          }
        ]
      }
    };

    let result;
    if (pageId) {
      // 2. Perform UPDATE (PATCH)
      console.log(`Order ${order_id} found in Notion. Updating page ${pageId}...`);
      const updateUrl = `https://api.notion.com/v1/pages/${pageId}`;
      const updateResp = await fetch(updateUrl, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${integrationToken}`,
          'Notion-Version': '2022-06-28'
        },
        body: JSON.stringify({
          properties: properties
        })
      });

      if (!updateResp.ok) {
        const errText = await updateResp.text();
        throw new Error(`Failed to update Notion page: ${errText}`);
      }
      result = await updateResp.json();
    } else {
      // 3. Perform CREATE (POST)
      console.log(`Order ${order_id} not found in Notion. Creating new page...`);
      const createUrl = `https://api.notion.com/v1/pages`;
      const createResp = await fetch(createUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${integrationToken}`,
          'Notion-Version': '2022-06-28'
        },
        body: JSON.stringify({
          parent: { database_id: databaseId },
          properties: properties
        })
      });

      if (!createResp.ok) {
        const errText = await createResp.text();
        throw new Error(`Failed to create Notion page: ${errText}`);
      }
      result = await createResp.json();
    }

    return new Response(
      JSON.stringify({ ok: true, action: pageId ? 'update' : 'create', result }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (e) {
    console.error('sync-to-notion error:', e);
    return new Response(
      JSON.stringify({ error: String(e) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
