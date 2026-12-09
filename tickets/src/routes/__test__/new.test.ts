import request from 'supertest';
import { describe, expect, it } from "vitest";
import app from '../../app.ts';

it('has a route handler for POST /api/tickets', async () => {
    const res = await request(app)
        .post('/api/tickets')
        .send({});
    
    expect(res.status).not.toEqual(404)

});

it('can only be accessed by signed-in users', async () => {
    await request(app)
        .post('/api/tickets')
        .send({})
        .expect(401)
});

it('returns a status other than 401 if the user is signed in', async () => {
    
});

it('returns an error if an invalid title is provided', async () => {

});

it('returns an error if an invalid price is provided', async () => {

});

it('creates a ticket if valid title and price are provided', async () => {

});