import { createUser, getAuthenticatedUser, updateAuthenticatedUser, updateUser } from '../actions/user.actions';
import { defineHandlers } from '../libs/handlersUtils';
import { HttpException } from '../libs/httpException';

function readBody(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw HttpException.BAD_REQUEST("Invalid user details");
  }
  const body = value as Record<string, unknown>;
  if (Object.keys(body).some(key => !["firstName", "lastName"].includes(key))) {
    throw HttpException.BAD_REQUEST("Unexpected profile field");
  }
  return body;
}

function readName(value: unknown): string {
  if (typeof value !== "string" || value.trim().length < 2 || value.trim().length > 25) {
    throw HttpException.BAD_REQUEST("Invalid name");
  }
  return value.trim();
}

const userHandlers = defineHandlers({
  create: async (req, res) => {
    const user = await createUser();
    return res.send({ data: { user } });
  },

  me: async (req, res) => {
    const me = await getAuthenticatedUser(req.headers.authorization);
    return res.send({ data: { me } });
  },

  search: async (req, res) => {
    res.send([]);
  },

  getById: (req, res) => {
    res.send("updated");
  },

  updateById: async (req, res) => {
    const { id } = req.params as { id?: string };

    if (!id || !/^[a-f0-9]{24}$/i.test(id)) {
      throw HttpException.BAD_REQUEST("Invalid user ID");
    }

    const me = await getAuthenticatedUser(req.headers.authorization);

    if (!me || String(me._id) !== id) {
      throw HttpException.FORBIDDEN();
    }

    const body = readBody(req.body);
    const data: { firstName?: string; lastName?: string } = {};

    if ("firstName" in body) data.firstName = readName(body.firstName);
    if ("lastName" in body) data.lastName = readName(body.lastName);

    if (!Object.keys(data).length) {
      throw HttpException.BAD_REQUEST("No profile fields supplied");
    }

    const user = await updateUser(id, data);
    return res.send({ data: { user } });
  },

  updateMe: async (req, res) => {
    const body = readBody(req.body);
    const user = await updateAuthenticatedUser({
      firstName: readName(body.firstName),
      lastName: readName(body.lastName),
    }, req.headers.authorization);

    return res.send({ data: { user } });
  },
});

export default userHandlers;
