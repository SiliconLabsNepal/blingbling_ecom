import app from '../server/src/index';

export default function handler(req: any, res: any) {
    // Restore original /api/<subpath> if Vercel rewrite forwarded it via __path
    if (req.url) {
        const parsed = new URL(req.url, 'http://localhost');
        const subPath = parsed.searchParams.get('__path');
        if (subPath !== null) {
            parsed.searchParams.delete('__path');
            const qs = parsed.searchParams.toString();
            req.url = `/api/${subPath.replace(/^\/+/, '')}${qs ? `?${qs}` : ''}`;
        }
    }

    return app(req, res);
}
