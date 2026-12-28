import {
  ActionGroup,
  Alert,
  AlertDescription,
  Avatar,
  Button,
  FormField,
  Input,
  SearchableSelect,
} from '@kz-rush/site-ui'
import './SurveyOptionsEditor.scss'
import type { EntityOption } from '../../../logic/entity/index.ts'
import type { SurveyOptionsEditorViewProps } from './types.ts'

export function SurveyOptionsEditorView(editor: SurveyOptionsEditorViewProps) {
  return (
    <section
      className="survey-options-editor"
      role="group"
      aria-label={editor.sectionTitle}
    >
      <div className="survey-options-editor__heading">
        <h6 className="survey-options-editor__title">{editor.sectionTitle}</h6>
        <p className="survey-options-editor__help">{editor.sectionHelp}</p>
      </div>

      {editor.optionsError !== null ? (
        <Alert variant="destructive">
          <AlertDescription>{editor.optionsError}</AlertDescription>
        </Alert>
      ) : null}

      {editor.isSearchMode ? (
        <p className="survey-options-editor__search-description">
          {editor.searchModeDescription}
        </p>
      ) : editor.rows.length === 0 ? (
        <p className="survey-options-editor__empty">{editor.emptyLabel}</p>
      ) : (
        <div className="survey-options-editor__list">
          {editor.rows.map((row) => (
            <div key={row.option.key} className="survey-options-editor__option">
              <div className="survey-options-editor__field">
                {editor.isEntity ? (
                  <FormField
                    id={`survey-option-${row.option.key}-entity`}
                    label={row.title}
                    error={row.entityError ?? undefined}
                  >
                    {(controlProps) => (
                      <div className="survey-options-editor__picker">
                        {row.entity?.avatar ? (
                          <Avatar src={row.entity.avatar} alt="" size="sm" />
                        ) : null}
                        <SearchableSelect<EntityOption>
                          {...controlProps}
                          className="survey-options-editor__select"
                          options={editor.entityOptions}
                          value={row.entity}
                          onValueChange={(entity) =>
                            editor.handleEntityChange(row.index, entity.id)
                          }
                          getOptionValue={(entity) => entity.id}
                          getOptionLabel={(entity) => entity.label}
                          placeholder={editor.entityCopy.placeholder}
                          searchPlaceholder={editor.entityCopy.searchPlaceholder}
                          searchAriaLabel={editor.entityCopy.searchLabel}
                          resultsAriaLabel={editor.entityCopy.resultsLabel}
                          emptyText={editor.entityCopy.emptyText}
                          aria-label={row.title}
                          invalid={row.entityError !== null}
                          renderOption={(entity) => (
                            <span className="survey-options-editor__option-label">
                              {entity.avatar !== null ? (
                                <Avatar src={entity.avatar} alt="" size="sm" />
                              ) : null}
                              {entity.label}
                            </span>
                          )}
                        />
                      </div>
                    )}
                  </FormField>
                ) : (
                  <FormField
                    id={`survey-option-${row.option.key}-label`}
                    label={row.title}
                    error={row.labelError ?? undefined}
                  >
                    {(controlProps) => (
                      <Input
                        {...controlProps}
                        invalid={row.labelError !== null}
                        value={row.option.label ?? ''}
                        placeholder={editor.optionTextPlaceholder}
                        onChange={(event) =>
                          editor.handleLabelChange(row.index, event.target.value)
                        }
                      />
                    )}
                  </FormField>
                )}
              </div>

              <ActionGroup
                className="survey-options-editor__option-actions"
                align="center"
              >
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  onClick={() => editor.handleMove(row.index, -1)}
                  disabled={!row.canMoveUp}
                  aria-label={row.moveUpLabel}
                  title={row.moveUpLabel}
                >
                  <span aria-hidden="true">↑</span>
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  onClick={() => editor.handleMove(row.index, 1)}
                  disabled={!row.canMoveDown}
                  aria-label={row.moveDownLabel}
                  title={row.moveDownLabel}
                >
                  <span aria-hidden="true">↓</span>
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => editor.handleRemove(row.index)}
                  aria-label={row.removeLabel}
                  title={row.removeLabel}
                >
                  <span aria-hidden="true">✕</span>
                </Button>
              </ActionGroup>
            </div>
          ))}
        </div>
      )}

      {editor.isSearchMode ? null : (
        <ActionGroup>
          <Button type="button" variant="outline" onClick={editor.handleAdd}>
            {editor.addLabel}
          </Button>
        </ActionGroup>
      )}
    </section>
  )
}
