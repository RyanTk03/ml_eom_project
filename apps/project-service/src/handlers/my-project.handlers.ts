import { CreateProjectRequestBody } from "@ml-eom/shared-types/requests-bodies/project-service";
import { createMyProject, listMyProjects } from "../actions/my-project.actions";
import { defineHandlers } from "../libs/handlersUtils"

const myProjectHandlers = defineHandlers({
  createProject: async (req, res) => {
    const project = await createMyProject(req.body as CreateProjectRequestBody, req.userToken);

    return res.send({ data: { project } });
  },

  listProjects: async (req, res) => {
    const projects = await listMyProjects(req.userToken);

    return res.send({ data: { projects } });
  },

  getOneOfMe: async (req, res) => {

  }
});

export default myProjectHandlers;
