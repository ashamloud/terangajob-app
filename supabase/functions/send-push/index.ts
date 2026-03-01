import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

    try {
        const { tokens, title, body, data } = await req.json()

        if (!tokens || tokens.length === 0) {
            return new Response(JSON.stringify({ success: true, sent: 0 }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            })
        }

        // Filtrer les tokens valides Expo
        const validTokens = tokens.filter((t: string) => t && t.startsWith('ExponentPushToken['))

        if (validTokens.length === 0) {
            return new Response(JSON.stringify({ success: true, sent: 0 }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            })
        }

        // Envoyer via l'API Expo Push
        const messages = validTokens.map((token: string) => ({
            to: token,
            sound: 'default',
            title,
            body,
            data: data || {},
        }))

        const response = await fetch('https://exp.host/--/api/v2/push/send', {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Accept-Encoding': 'gzip, deflate',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(messages),
        })

        const result = await response.json()
        console.log('[send-push] Résultat:', JSON.stringify(result))

        return new Response(JSON.stringify({ success: true, sent: validTokens.length, result }), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })

    } catch (error) {
        console.error('[send-push] Erreur:', error.message)
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
    }
})
