/**
 * Results form of a domain profile: the UI of the "Analyze Results" user task of a
 * workflow. It is the HTML of an embedded Camunda 7 form, written in the domain profile
 * editor. The modeler only deploys it with the workflow, what it shows is up to the
 * profile. Without a form, Camunda shows the form the backend generates.
 */

/** Id of the user task the backend generates before the end event. */
const RESULTS_TASK_ID = "Task_analyze_results";

const FORM_NAME = "analyze-results.html";

const CAMUNDA_NS = "http://camunda.org/schema/1.0/bpmn";

/** Starting point for an own form, offered by the editor. */
export const RESULTS_FORM_EXAMPLE = `<form role="form" name="analyzeResults">
  <div class="results">Loading the results...</div>

  <script cam-script type="text/form-script">
    var root = camForm.formElement[0].querySelector(".results");
    var api = window.location.pathname.split("/app/")[0] + "/api/engine/engine/default";
    var variablesUrl = api + "/task/" + camForm.taskId + "/variables";

    fetch(variablesUrl + "?deserializeValues=false", { credentials: "same-origin" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (variables) {
        root.textContent = "";
        Object.keys(variables).sort().forEach(function (name) {
          var variable = variables[name];
          var title = document.createElement("h4");
          title.textContent = name;
          root.appendChild(title);

          var mimeType = (variable.valueInfo || {}).mimeType || "";
          var fileUrl = variablesUrl + "/" + encodeURIComponent(name) + "/data";
          var content;
          if (variable.type === "File" && mimeType.indexOf("image/") === 0) {
            content = document.createElement("img");
            content.src = fileUrl;
            content.style.maxWidth = "100%";
          } else if (variable.type === "File") {
            content = document.createElement("a");
            content.href = fileUrl;
            content.textContent = "Download";
          } else {
            content = document.createElement("pre");
            content.textContent = String(variable.value);
          }
          root.appendChild(content);
        });
      })
      .catch(function (error) {
        root.textContent = "The results could not be loaded: " + error.message;
      });
  </script>
</form>
`;

/** Why Camunda could not show the form, or null. */
export function resultsFormProblem(html: string): string | null {
  return /<form[\s>]/i.test(html)
    ? null
    : "The HTML needs a <form> element, otherwise Camunda cannot show it.";
}

/**
 * Lets the "Analyze Results" task of a generated workflow use the given form.
 * `formFile` has to be deployed with the returned workflow. Workflows without that
 * task, or whose task has a form key already, are unchanged.
 */
export function withResultsForm(
  xml: string,
  html: string | undefined,
): { xml: string; formFile: File | null } {
  const unchanged = { xml, formFile: null };
  if (!html || resultsFormProblem(html)) return unchanged;

  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.getElementsByTagName("parsererror").length > 0) return unchanged;
  const task = Array.from(doc.getElementsByTagNameNS("*", "userTask")).find(
    (element) => element.getAttribute("id") === RESULTS_TASK_ID,
  );
  if (!task || task.hasAttributeNS(CAMUNDA_NS, "formKey")) return unchanged;

  task.setAttributeNS(
    CAMUNDA_NS,
    "camunda:formKey",
    `embedded:deployment:${FORM_NAME}`,
  );
  return {
    xml: new XMLSerializer().serializeToString(doc),
    formFile: new File([html], FORM_NAME, { type: "text/html" }),
  };
}

const MODEL_PROFILES_KEY = "workflow-domain-profiles";
const MAX_MODEL_PROFILES = 200;

function readModelProfiles(): [uuid: string, profile: string][] {
  try {
    const entries = JSON.parse(localStorage.getItem(MODEL_PROFILES_KEY) ?? "[]");
    return Array.isArray(entries) ? entries : [];
  } catch {
    return [];
  }
}

/**
 * Remembers the domain profile a model was transformed with. Workflows are deployed
 * from the history, when another profile can be active, and the backend does not store
 * the profile of a request.
 */
export function rememberModelProfile(uuid: string, profileName: string) {
  const entries = readModelProfiles().filter(([id]) => id !== uuid);
  entries.push([uuid, profileName]);
  try {
    localStorage.setItem(
      MODEL_PROFILES_KEY,
      JSON.stringify(entries.slice(-MAX_MODEL_PROFILES)),
    );
  } catch (error) {
    console.warn("The domain profile of the model was not stored:", error);
  }
}

/** The profile a model was transformed with, the active one if that is not known. */
export function profileOfModel<T extends { name: string }>(
  uuid: string,
  profiles: T[],
  activeProfile: string,
): T | undefined {
  const name =
    readModelProfiles().find(([id]) => id === uuid)?.[1] ?? activeProfile;
  return profiles.find((profile) => profile.name === name);
}
