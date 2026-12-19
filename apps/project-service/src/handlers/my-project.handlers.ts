import { CreateProjectRequestBody } from "@ml-eom/shared-types/requests-bodies/project-service";
import { parseRepoForm } from "../libs/repository-plan";
import { HttpException } from "../libs/httpException";
import { createMyProject, listMyProjects } from "../actions/my-project.actions";
import { getMyProjectOverview } from "../actions/my-project-overview.actions";
import { defineHandlers } from "../libs/handlersUtils"

const myProjectHandlers = defineHandlers({
  createProject: async (req, res) => {
    const data = parseRepoForm(req.body);
    if (!data) throw HttpException.BAD_REQUEST("Formulaire projet invalide.");
    const project = await createMyProject(data, req.userToken);
    return res.code(201).send({ data: { project } });
  },

  listProjects: async (req, res) => {
    const projects = await listMyProjects(req.userToken);

    return res.send({ data: { projects } });
  },

  getOneOfMe: async (req, res) => {
    const { id } = req.params as { id?: string };
    const data = await getMyProjectOverview(id, req.userToken);
    return res.send({ data });
  }
});

export default myProjectHandlers;
