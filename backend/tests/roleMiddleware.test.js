const roleMiddleware = require('../middleware/roleMiddleware');

describe('roleMiddleware', () => {
    const mockRes = () => {
        const res = {};
        res.status = jest.fn().mockReturnValue(res);
        res.json = jest.fn().mockReturnValue(res);
        return res;
    };

    it('allows request when user role is permitted', () => {
        const req = { user: { role: 'admin' } };
        const res = mockRes();
        const next = jest.fn();

        roleMiddleware('admin', 'moderator')(req, res, next);

        expect(next).toHaveBeenCalledTimes(1);
        expect(res.status).not.toHaveBeenCalled();
    });

    it('rejects request when user is missing', () => {
        const req = {};
        const res = mockRes();
        const next = jest.fn();

        roleMiddleware('admin')(req, res, next);

        expect(next).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(401);
    });

    it('rejects request when user role is not permitted', () => {
        const req = { user: { role: 'customer' } };
        const res = mockRes();
        const next = jest.fn();

        roleMiddleware('admin', 'moderator')(req, res, next);

        expect(next).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(403);
    });
});
